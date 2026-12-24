/** Stage all dependent frame dimensions together. Only accepted tiles can be exported. */
import {useState} from 'react';
import type {FrameDesign,AssetDesign} from '../model/definition.ts';
import {frameRules,hardwareRules,type Hardware} from '../model/frame.ts';
import type {WallArtEditor} from './useWallArt.ts';

const example:Hardware={headSeat:'countersink',shankDiameter:3,throughDiameter:3.4,headDiameter:6.4,countersinkAngle:90,headDepth:1.5,remainingSeatMaterial:2.3,holeEdgeLigament:1.2,requestedHoleCount:4};
function label(key:string){return key.replace(/[A-Z]/g,c=>' '+c.toLowerCase()).replace(/^./,c=>c.toUpperCase());}

export function FrameControls({editor,design}:{editor:WallArtEditor;design:FrameDesign|AssetDesign}){
  const [f,frame]=useState(design.frame),[b,bed]=useState(design.bed);
  const [zones,setZones]=useState(JSON.stringify(b.keepouts)),[error,setError]=useState('');
  const {snapshot,frameView,setFrameView}=editor,accepted=snapshot.accepted?.layout?.frame;
  const h=f.hardware;
  function field(key:string,value:number,change:(n:number)=>void,[min,max,step]:readonly number[]){
    return <label key={key} className="parameter-field">{label(key)}{key==='countersinkAngle'?' (°)':key==='requestedHoleCount'?'':' (mm)'}
      <input type="number" min={min} max={max} step={step} value={Number.isFinite(value)?value:''} onChange={e=>change(e.target.valueAsNumber)}/></label>;
  }
  function apply(){
    try{setError('');editor.applyFrame({...design,frame:f,bed:{...b,keepouts:JSON.parse(zones)}});}
    catch(e){setError(e instanceof SyntaxError?'Enter keepouts as JSON polygons.':String(e));}
  }
  return <>
    <p>CAD evaluation only. Bond seats and tile backs to test samples before assessing a rigid carrier. No wall installation or load rating.</p>
    {(['frameEnabled','lightweightPockets','screwHoles'] as const).map(key=><label key={key}><input type="checkbox" checked={f[key]} onChange={e=>frame({...f,[key]:e.target.checked})}/>{label(key)}</label>)}
    <div className="parameter-grid">{(Object.keys(frameRules) as (keyof typeof frameRules)[]).map(k=>field(k,f[k],n=>frame({...f,[k]:n}),frameRules[k]))}</div>
    {f.screwHoles&&<><p>Measure the screw first. The example is a test fixture only.</p>
      <button type="button" onClick={()=>frame({...f,hardware:example,hardwareProfileId:'custom-v1'})}>Use 3 mm test fixture</button>
      {h&&<><label className="parameter-field">Head seat<select value={h.headSeat} onChange={e=>frame({...f,hardware:{...h,headSeat:e.target.value as Hardware['headSeat']}})}><option value="countersink">Countersink</option><option value="counterbore">Counterbore</option></select></label>
        <div className="parameter-grid">{(Object.keys(hardwareRules) as (keyof typeof hardwareRules)[]).map(k=>field(k,h[k],n=>frame({...f,hardware:{...h,[k]:n}}),hardwareRules[k]))}</div></>}
    </>}
    <details><summary>Tile build plate</summary>
      <div className="parameter-grid">{(['bedWidth','bedDepth','buildHeight'] as const).map(k=>field(k,b[k],n=>bed({...b,[k]:n}),[k==='buildHeight'?20:80,1000,1]))}</div>
      <label><input type="checkbox" checked={b.perEdgeMargins} onChange={e=>bed({...b,perEdgeMargins:e.target.checked})}/>Individual margins</label>
      <div className="parameter-grid">{(b.perEdgeMargins?['left','right','front','back'] as const:['margin'] as const).map(k=>field(k,b[k],n=>bed({...b,[k]:n}),[0,50,.5]))}</div>
      <label><input type="checkbox" checked={b.rotations==='quarter-turns'} onChange={e=>bed({...b,rotations:e.target.checked?'quarter-turns':'fixed'})}/>Allow quarter turns</label>
      <label className="parameter-field">Keepouts (counterclockwise XY polygons in mm, JSON)<textarea value={zones} maxLength={100000} onChange={e=>setZones(e.target.value)}/></label>
    </details>
    <button type="button" disabled={snapshot.status!=='ready'||!!snapshot.exporting||editor.dirty} onClick={apply}>Apply frame</button>
    {error&&<p role="alert">{error}</p>}
    {accepted&&<><h3>Accepted frame</h3>
      <p>{[0,1,2].map(i=>(Math.max(...accepted.parts.map(t=>t.assemblyBounds.max[i]!))-Math.min(...accepted.parts.map(t=>t.assemblyBounds.min[i]!))).toFixed(2)).join(' × ')} mm</p>
      <p>{accepted.tiles.length} tiles · {(accepted.parts.reduce((s,t)=>s+t.part.volume,0)*editor.doc.printer.density/1000).toFixed(2)} g solid · {accepted.centers.length} seats · {accepted.boss.toFixed(2)} mm boss</p>
      <label className="parameter-field">Preview parts<select value={frameView.mode} onChange={e=>{editor.setPlan(false);setFrameView({...frameView,mode:e.target.value});}}>{['Assembly','Artwork','Frame only'].map(m=><option key={m}>{m}</option>)}</select></label>
      <label>Frame colour<input type="color" value={frameView.colour} onChange={e=>setFrameView({...frameView,colour:e.target.value})}/></label>
      <details><summary>Tile map</summary><p>Top row first. Wall side down. Map only to preserve the flat bonding surface. Solid pockets: {accepted.exceptions.join(', ')||'none'}.</p>
        {accepted.tiles.map(t=><p key={t.id}>{t.id} · Neighbors: {t.neighbors.join(', ')||'none'} · {JSON.stringify(t.print)}</p>)}</details>
      <div className="model-actions">{(['step','stl','3mf'] as const).map(format=><button type="button" key={format} disabled={!editor.exportReady} onClick={()=>editor.exportModel(format,true)}>Frame {format.toUpperCase()}</button>)}</div>
      <p>Fit coupon: two 80 mm cells, a plain split and the accepted seat settings. Test on a carrier sample.</p>
      <button type="button" disabled={!editor.exportReady} onClick={()=>editor.exportModel('3mf','coupon')}>Fit coupon 3MF</button>
    </>}
  </>;
}
