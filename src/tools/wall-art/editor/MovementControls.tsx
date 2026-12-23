/** Numeric alternative to every plan gesture. */
import type { WallArtEditor } from './useWallArt.ts';
import type { Influence } from '../model/parameters-v4.ts';

export function MovementControls({editor:e}:{editor:WallArtEditor}){
  const {points,selection:i,drafts}=e,q=points[i],full=points.length>=8;
  const width=Number(drafts.width),height=Number(drafts.height);
  function input(key:string,label:string,min:number,max:number,step:number,global=false){
    const name=global?key:`point.${i}.${key}`,value=q?.[key as keyof Influence];
    return <div className="parameter-field"><label htmlFor={name}>{label}</label>
      <input id={name} type="number" min={min} max={max} step={step} aria-invalid={e.inputError?.field===key}
        value={drafts[name]??Number(Number(value).toFixed(2))} onChange={event=>e.change(name,event.target.value)}
        onBlur={e.commit} onKeyDown={event=>{if(event.key==='Enter')e.commit();}}/>
      <small>{min}–{max}</small></div>;
  }
  const remove=()=>e.replacePoints(points.filter((_,j)=>j!==i),Math.max(0,i-1));
  const adjusted=e.snapshot.accepted?.layout?.parts.filter(p=>p.movement?.limits.length).length;
  return <details className="layout-advanced"><summary>Movement</summary>
    <p aria-live="polite">{points.length} of 8 points. Negative strength reverses direction.</p>
    <div className="model-actions">{points.map((point,j)=><button key={point.id} aria-pressed={j===i} disabled={!e.validDraft} onClick={()=>{e.select(j);e.setPlan(true);e.place(false);}}>Select {j+1}: {point.type}</button>)}</div>
    <div className="model-actions">
      <button disabled={full||!e.validDraft} onClick={()=>e.addPoint()}>Add point</button>
      <button disabled={full||!e.validDraft} aria-pressed={e.placing} onClick={()=>{e.setPlan(true);e.place(!e.placing);}}>Place on plan</button>
      <button disabled={!q||full||!e.validDraft} onClick={()=>e.addPoint(q)}>Clone point</button>
      <button disabled={!q||!e.validDraft} onClick={remove}>Remove point</button>
      <button disabled={!e.undo} onClick={()=>e.undo?.()}>Undo movement</button>
    </div>
    {e.placing&&<p>Click the plan to add a point. Escape cancels.</p>}
    {q&&<div className="parameter-grid">
      <div className="parameter-field"><label htmlFor="point-type">Point type</label><select id="point-type" value={q.type} disabled={!e.validDraft} onChange={event=>{e.change(`point.${i}.type`,event.target.value);e.commit();}}>
        <option value="swirl">Swirl</option><option value="magnet">Magnet</option><option value="flow">Flow</option></select></div>
      {input('x','Center X (mm)',-width/2,width/2,1)}{input('y','Center Y (mm)',-height/2,height/2,1)}
      {input('strength','Strength',-10,10,.1)}{input('lean','Lean',0,3,.05)}
      {q.type==='flow'?<>{input('direction','Direction (degrees)',0,360,5)}{input('bandwidth','Bandwidth (mm)',0,Math.max(width,height),10)}</>:<>
        {input('radius','Radius (mm)',20,2000,5)}{input('fade','Fade (mm)',50,2000,5)}
        {q.type==='swirl'&&input('opening','Opening',-1,1,.05)}</>}
    </div>}
    <div className="layout-policies">{Object.entries({calmRing:'Raise a calm ring around swirl centers',sharpenStrongTips:'Narrow strongly influenced tips',shortenUnsupportedTips:'Shorten unsupported tips by limiting lateral reach'}).map(([key,label])=><label key={key}><input type="checkbox" checked={drafts[key]==='true'} onChange={event=>{e.change(key,String(event.target.checked));e.commit();}}/>{label}</label>)}</div>
    <div className="parameter-grid">{input('movementSeed','Movement seed',1,9999,1,true)}{input('directionalJitter','Directional jitter',0,1,.01,true)}{input('maximumLeanAngle','Maximum lean (degrees)',0,60,1,true)}</div>
    <p>{adjusted??0} accepted parts adjusted. {drafts.shortenUnsupportedTips==='false'?'Angle limit off. Overhangs may need support.':'The angle limit preserves height. Check supports in your slicer.'} See the numbered plan for part details.</p>
  </details>;
}
