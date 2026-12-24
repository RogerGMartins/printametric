/** Map validated unit rings to assembly millimetres. Each island owns its holes. */
import {draw, Drawing, Blueprint, Blueprints, CompoundBlueprint} from 'replicad';
import type {OutlineAsset} from '../../assets/outline.ts';

export function importedOutline(asset:OutlineAsset,width:number,height:number,fit:'contain'|'stretch'){
  const w=fit==='stretch'?width:Math.min(width,height*asset.aspect);
  const h=fit==='stretch'?height:Math.min(height,width/asset.aspect);
  function polygon(index:number){
    const points=asset.rings[index]!.points.map(([x,y]):[number,number]=>[(x-.5)*w,(y-.5)*h]);
    const pen=draw(points[0]!);
    for(const point of points.slice(1))pen.lineTo(point);
    const loop=pen.close().blueprint;
    if(!(loop instanceof Blueprint))throw Error('Expected a single SVG ring.');
    return loop;
  }
  const loops:Blueprint[]=[];
  try{
    for(const index of asset.rings.keys())loops.push(polygon(index));
    const islands=loops.flatMap((outer,index):Array<Blueprint|CompoundBlueprint>=>{
      if(asset.rings[index]!.parent!==null)return [];
      const holes=loops.filter((_,i)=>asset.rings[i]!.parent===index);
      return [holes.length?new CompoundBlueprint([outer,...holes]):outer];
    });
    if(!islands.length)throw Error('Empty imported outline.');
    return {drawing:new Drawing(islands.length===1?islands[0]:new Blueprints(islands)),delete(){for(const loop of loops)loop.delete();}};
  }catch(error){for(const loop of loops)loop.delete();throw error;}
}
