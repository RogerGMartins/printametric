/** Frame in assembly mm. Seat at z=0. Caller owns the returned backing. */
import {deserializeShape,Face,measureDistanceBetween,type Shape3D} from 'replicad';
import type {Kernel} from '../../../shared/geometry/kernel.ts';
import {DesignError} from '../model/budget.ts';
import type {Frame} from '../model/frame.ts';
import type {ParametersV2} from '../model/parameters-v2.ts';
import {movementPairs} from './clearance.ts';
import type {BaseContour} from './layout-metadata.ts';
import {describeFace,drawingComponents,offsetComponent,assemblyDrawing,type PlanarComponent} from './layouts/clip.ts';
import {nativeOutline,polygon} from './layouts/outlines.ts';
import {importedOutline} from './layouts/imported.ts';
import type {CustomOutline} from './batch-protocol.ts';
import {usesWholeCells,type XY} from './layouts/cells.ts';
import {nativeBoolean,nativeExtrude,nativeTranslate,requireSolid} from './native-operations.ts';
import {nativeResources} from './native-resources.ts';
import {cutSeats} from './frame-seats.ts';

/** Whole triangles and hexagons share straight edges. Cancel pairs, then walk the perimeter. */
function wholeOutline(kernel:Kernel,p:ParametersV2,bases:readonly BaseContour[],charge:()=>void){
  const edges=new Map<string,[XY,XY]>();
  const key=([x,y]:XY)=>`${Math.round(x*1e6)},${Math.round(y*1e6)}`;
  for(const base of bases){
    charge();
    const {own,dispose}=nativeResources();
    try{
      const face=own(deserializeShape(base.nativeFace));
      if(!(face instanceof Face))throw new DesignError('FRAME','Invalid whole cell.');
      const cells=offsetComponent(kernel,describeFace(face),p.gap/2);
      for(const cell of cells)own(cell.face);
      if(cells.length!==1)throw new DesignError('FRAME','Cannot identify a whole cell.');
      const cell=assemblyDrawing(cells[0]!.face);own(cell.blueprint);
      for(const curve of cell.blueprint.curves){
        const a=curve.firstPoint,b=curve.lastPoint;
        const id=[key(a),key(b)].sort().join(':');
        if(!edges.delete(id))edges.set(id,[a,b]);
      }
    }finally{dispose();}
  }
  const links=new Map<string,XY[]>();
  for(const [a,b] of edges.values())for(const [from,to] of [[a,b],[b,a]] as const){
    const k=key(from),list=links.get(k)??[];list.push(to);links.set(k,list);
  }
  const path:XY[]=[];
  let point=edges.values().next().value?.[0];
  while(point&&links.has(key(point))){
    const neighbors:XY[]=links.get(key(point))!;
    if(neighbors.length!==2)throw new DesignError('FRAME','Ambiguous whole-cell perimeter.');
    path.push(point);links.delete(key(point));point=neighbors.find(v=>links.has(key(v)));
  }
  if(links.size||path.length<3)throw new DesignError('FRAME','Disconnected whole-cell perimeter.');
  return polygon(path);
}

export function pocketBacking(kernel:Kernel,p:ParametersV2,bases:readonly BaseContour[],f:Frame,charge:()=>void,custom?:CustomOutline){
  if(!bases.length||bases.length>4000)throw new DesignError('FRAME','Expected a bounded layout.');
  const {own,dispose}=nativeResources();
  function single(parts:PlanarComponent[]){
    for(const part of parts)own(part.face);
    if(parts.length!==1)throw new DesignError('FRAME','The frame offset split or erased a contour.');
    return parts[0]!;
  }
  try{
    const imported=custom?own(importedOutline(custom.asset,p.width,p.height,custom.fit)):undefined;
    const outline=imported?.drawing??(usesWholeCells(p)?wholeOutline(kernel,p,bases,charge):nativeOutline(p));
    if(!imported)own(outline.blueprint);
    const inner=single(drawingComponents(outline));
    let outer=single(offsetComponent(kernel,inner,10+f.extraBorderWidth));
    if(f.cornerRadius&&p.outline!=='ellipse'){
      const edges=outer.face.edges;
      try{if(edges.some(edge=>edge.length<2*f.cornerRadius-1e-7))throw new DesignError('FRAME','Reduce the corner radius.');}
      finally{for(const edge of edges)edge.delete();}
      const source=assemblyDrawing(outer.face);own(source.blueprint);
      const rounded=source.fillet(f.cornerRadius);own(rounded.blueprint);
      outer=single(drawingComponents(rounded));
    }
    const border=own(outer.face.clone().outerWire());
    const pockets:Shape3D[]=[],openings:Shape3D[]=[],exceptions:string[]=[];
    const placed=bases.map(base=>{
      charge();
      const face=own(deserializeShape(base.nativeFace));
      if(!(face instanceof Face))throw new DesignError('FRAME','Expected a native seat face.');
      const pocket=single(offsetComponent(kernel,describeFace(face),f.pocketClearance));
      const wire=own(pocket.face.clone().outerWire());
      if(!(measureDistanceBetween(wire,face)>=f.pocketClearance-1e-7&&measureDistanceBetween(border,pocket.face)>=1.2-1e-7))
        throw new DesignError('FRAME',`Insufficient perimeter or clearance at ${base.id}.`);
      pockets.push(own(nativeExtrude(kernel,pocket.face,f.ribHeight+1)));
      if(f.lightweightPockets){
        const holes=offsetComponent(kernel,describeFace(face),-2);
        for(const hole of holes)own(hole.face);
        const hole=holes[0],edge=own(face.clone().outerWire());
        if(holes.length===1&&hole&&measureDistanceBetween(edge,hole.face)>=2-1e-7)
          openings.push(own(nativeExtrude(kernel,hole.face,-f.plateThickness-1)));
        else exceptions.push(`${base.id}: no continuous 2 mm seat`);
      }
      const box=own(pocket.face.boundingBox),[min,max]=box.bounds;
      return {id:base.id,bounds:{min,max},face:pocket.face};
    });
    for(const [a,b] of movementPairs(placed,1.2)){
      charge();
      if(!(measureDistanceBetween(placed[a]!.face,placed[b]!.face)>=1.2-1e-7))throw new DesignError('FRAME',`Thin rib between ${placed[a]!.id} and ${placed[b]!.id}.`);
    }
    const blank=own(nativeExtrude(kernel,outer.face,f.plateThickness+f.ribHeight+f.extraBorderHeight));
    const plate=own(nativeTranslate(kernel,blank,0,0,-f.plateThickness));
    let body=plate;
    if(f.extraBorderHeight){
      const tool=own(nativeExtrude(kernel,inner.face,f.extraBorderHeight+1));
      body=own(nativeBoolean(kernel,'cut',body,own(nativeTranslate(kernel,tool,0,0,f.ribHeight))));
    }
    if(openings.length)body=own(nativeBoolean(kernel,'cut',body,openings));
    body=own(nativeBoolean(kernel,'cut',body,pockets));
    if(!f.screwHoles)return {solid:requireSolid(body.clone()),exceptions,centers:[] as [number,number][],radius:0,boss:0};
    if(!f.hardware)throw new DesignError('FRAME','Enter measured hardware.');
    const mid=single(offsetComponent(kernel,inner,(10+f.extraBorderWidth)/2));
    const seats=cutSeats(kernel,body,f,inner.face,mid.face,outer.face,own,charge);
    return {...seats,solid:requireSolid(seats.solid),exceptions};
  }finally{dispose();}
}
