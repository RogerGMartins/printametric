import {text} from './messages.ts';
/** Accepted contour geometry only. Plan labels and lookup selection are preview
 * annotations; they never modify printable meshes or native export sources. */
import type { LayoutSnapshot } from '../geometry/batch-protocol.ts';
import { useState,useEffect,type PointerEvent } from 'react';
import type { WallArtEditor } from './useWallArt.ts';
import type { Influence } from '../model/parameters-v4.ts';

export function WallArtPlan({layout,number,setNumber,editor:e}:{layout:LayoutSnapshot;number:number;setNumber:(value:number)=>void;editor:WallArtEditor}) {
  const [drag,setDrag]=useState<{key:string;pointer:number;point:Influence}|null>(null);
  useEffect(()=>{function cancel(event:KeyboardEvent){if(event.key==='Escape')setDrag(null);}
    window.addEventListener('keydown',cancel);return()=>window.removeEventListener('keydown',cancel);},[]);
  const selected=e.points[e.selection],q=drag?.point??selected;
  function position(event:PointerEvent<SVGSVGElement>,key:string){
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse());
    const clip=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,Number(n.toFixed(2))));
    const w=Number(e.drafts.width)/2,h=Number(e.drafts.height)/2;
    if(!selected||key==='center')return {x:clip(p.x,-w,w),y:clip(-p.y,-h,h)};
    const distance=Math.hypot(p.x-selected.x,-p.y-selected.y);
    return key==='radius'?{radius:clip(distance,20,2000)}:{fade:clip(distance-selected.radius,50,2000)};
  }
  const index=Math.min(Math.max(number-1,0),layout.bases.length-1),base=layout.bases[index]!,part=layout.parts[index]!;
  const {min,max}=layout.result.bounds,width=max[0]-min[0],height=max[1]-min[1],pad=Math.max(width,height)*.04;
  const it=e.locale==='it';
  const status=it?(part.identification.status==='engraved'?`Incisione · cifra da ${part.identification.height.toFixed(2)} mm${part.identification.orientationMark?' · freccia +Y':''}`:part.identification.status==='map-only'?'Numero solo sulla mappa':'Incisione disattivata'):
    part.identification.status==='engraved'?`Engraved · ${part.identification.height.toFixed(2)} mm numeral${part.identification.orientationMark?' · +Y arrow':''}`:part.identification.status==='map-only'?'Map-only ID':'Engraving disabled';
  const box=part.assemblyBounds,detailWidth=box.max[0]-box.min[0],detailHeight=box.max[1]-box.min[1],detailPad=Math.max(detailWidth,detailHeight)*.15;
  return <section className="numbered-plan" aria-label={text(e.locale,"Numbered plan")}>
    <svg className="plan-drawing" viewBox={`${min[0]-pad} ${-max[1]-pad} ${width+pad*2} ${height+pad*2}`} role="img" aria-label={it?`Vista frontale, ${layout.bases.length} elementi numerati, ${layout.excluded.length} frammenti esclusi, elemento selezionato ${index+1}. +Y verso l’alto.`:`Assembly front view, ${layout.bases.length} numbered parts; ${layout.excluded.length} excluded fragments; selected part ${index+1}. +Y points up.`}
      style={{touchAction:e.placing?'none':undefined}}
      onPointerDown={event=>{
        if(!e.validDraft||!event.isPrimary||event.button!==0)return;
        const key=(event.target as SVGElement).dataset.handle;
        if(e.placing||!key||!selected)return;
        event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);setDrag({key,pointer:event.pointerId,point:selected});
      }} onClick={event=>{if(e.placing&&e.validDraft)e.addPoint(position(event as unknown as PointerEvent<SVGSVGElement>,'center'));}}
      onPointerMove={event=>{if(drag?.pointer===event.pointerId)setDrag({...drag,point:{...drag.point,...position(event,drag.key)}});}}
      onPointerCancel={()=>setDrag(null)} onLostPointerCapture={()=>setDrag(null)}
      onPointerUp={event=>{if(drag?.pointer===event.pointerId){
        if(selected?.id===drag.point.id)e.replacePoints(e.points.map(p=>p===selected?{...p,...position(event,drag.key)}:p),e.selection);
        setDrag(null);
      }}}>
      {layout.bases.map((item,i)=><g key={item.id} className={i===index?'plan-part selected':'plan-part'}>{item.paths.flat().map((path,j)=><path key={j} d={path}/>)}<text x={item.centroid[0]} y={-item.centroid[1]} fontSize={Math.min(layout.parameters.pitch*.2,10)} textAnchor="middle" dominantBaseline="central">{item.mapNumber}</text></g>)}
      {layout.excluded.map(item=><g className="plan-excluded" key={item.id}>{item.paths.flat().map((path,j)=><path key={j} d={path}/>)}<text x={item.centroid[0]} y={-item.centroid[1]} fontSize={Math.min(layout.parameters.pitch*.22,12)} textAnchor="middle">×</text></g>)}
      <defs><marker id="tip-arrow" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path fill="currentColor" d="M0 0L5 2.5L0 5Z"/></marker></defs>
      {layout.parts.map(({movement:m},i)=>m&&m.effective>0&&<line key={i} stroke="currentColor" strokeWidth={width/480} markerEnd="url(#tip-arrow)" x1={m.anchor[0]} y1={-m.anchor[1]} x2={m.anchor[0]+m.displacement[0]} y2={-m.anchor[1]-m.displacement[1]}/>)}
      {q&&<g transform={`translate(${q.x},${-q.y})`} stroke="currentColor" fill="none" strokeWidth={pad*.12} strokeDasharray={e.dirty?'5 3':undefined} style={{touchAction:'none',cursor:'grab'}}>
        {q.type!=='flow'&&<><circle data-handle="radius" r={q.radius}/><circle data-handle="fade" r={q.radius+q.fade} strokeDasharray="6 4" pointerEvents="all" fill="none" style={{pointerEvents:'stroke'}}/></>}
        <circle data-handle="center" r={pad*.75} fill="currentColor"/>
      </g>}
    </svg>
    <div className="part-lookup">
      {q&&<p>{e.dirty?(it?'Bozza':'Draft'):(it?'Punto':'Point')} {e.selection+1}: ({q.x.toFixed(2)}, {q.y.toFixed(2)}) mm{q.type!=='flow'&&` · ${it?'Raggio':'Radius'} ${q.radius.toFixed(2)} mm · ${it?'Dissolvenza':'Fade'} ${q.fade.toFixed(2)} mm`}</p>}
      {e.version===4&&<button disabled={!selected||!!drag||!e.validDraft} onClick={e.removeSelected}>{text(e.locale,"Remove selected point")}</button>}
      {part.movement&&<p>{text(e.locale,"Requested")} {part.movement.requested.toFixed(2)} mm {it?'a':'at'} {part.movement.requestedAngle.toFixed(2)}°. {it?'Effettivo':'Effective'} {part.movement.effective.toFixed(2)} mm {it?'a':'at'} {part.movement.effectiveAngle.toFixed(2)}°. {part.movement.limits.join(', ')}</p>}
      <p>{e.locale==='it'?"Vista frontale dell’insieme, +Y verso l’alto. Per leggere il numero sul retro, capovolgi la parte attorno al suo asse X locale. I frammenti esclusi hanno il contorno tratteggiato e una x.":"Assembly front view · +Y up. Turn a part over about its local X axis to read its underside number. Excluded fragments use dashed outlines and × marks."}</p>
      <div className="model-actions"><button type="button" disabled={index===0} onClick={()=>setNumber(index)}>{text(e.locale,"Previous part")}</button><label htmlFor="lookup-number">{text(e.locale,"Part number")}<input id="lookup-number" type="number" min={1} max={layout.bases.length} step={1} value={index+1} onChange={event=>{const value=Number(event.target.value);if(Number.isInteger(value)&&value>=1&&value<=layout.bases.length)setNumber(value);}}/></label><button type="button" disabled={index===layout.bases.length-1} onClick={()=>setNumber(index+2)}>{text(e.locale,"Next part")}</button></div>
      <p aria-live="polite">{text(e.locale,"Part")} {index+1} {it?'di':'of'} {layout.bases.length} · {status}</p><p className="part-identity">{base.id}</p>
      {part.identification.status==='map-only'&&<p>{it?(part.identification.reason==='residual-floor'?'Il fondo è troppo sottile per le incisioni richieste. Numero e freccia omessi.':'Lo spazio non basta per rispettare le distanze minime. Numero e freccia omessi.'):part.identification.reason==='residual-floor'?'This valid part is too thin for the requested underside cuts. Number and arrow were omitted.':'The underside number and arrow could not fit within the required clearances. Both marks were omitted.'}</p>}
      <svg className="part-detail" viewBox={`${box.min[0]-detailPad} ${-box.max[1]-detailPad} ${detailWidth+2*detailPad} ${detailHeight+2*detailPad}`} role="img" aria-label={it?`Elemento ${index+1}, contorno frontale ingrandito. +Y verso l’alto.`:`Part ${index+1} enlarged front-view contour. Assembly +Y points up.`}>
        <g className="plan-part selected">{base.paths.flat().map((path,i)=><path key={i} d={path}/>)}</g>
      </svg>
      <p>{e.locale==='it'?"Contorno selezionato, vista frontale, +Y verso l’alto. Se il numero compare solo sulla mappa, confronta la forma e l’orientamento.":"Selected contour · front view · +Y up. Match this shape and orientation when the part has a map-only ID."}</p>
    </div>
  </section>;
}
