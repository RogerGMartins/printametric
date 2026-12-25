import {text} from './messages.ts';
/** Numeric alternative to every plan gesture. */
import type { WallArtEditor } from './useWallArt.ts';
import type { Influence } from '../model/parameters-v4.ts';

const fields={x:'Centro X (mm)',y:'Centro Y (mm)',strength:'Intensità',lean:'Inclinazione',direction:'Direzione (gradi)',bandwidth:'Larghezza fascia (mm)',radius:'Raggio (mm)',fade:'Dissolvenza (mm)',opening:'Apertura',movementSeed:'Seme del movimento',directionalJitter:'Variazione della direzione',maximumLeanAngle:'Inclinazione massima (gradi)'};

export function MovementControls({editor:e}:{editor:WallArtEditor}){
  const {points,selection:i,drafts}=e,q=points[i],full=points.length>=8;
  const width=Number(drafts.width),height=Number(drafts.height);
  const it=e.locale==='it';
  function input(key:keyof typeof fields,label:string,min:number,max:number,step:number,global=false){
    const name=global?key:`point.${i}.${key}`,value=q?.[key as keyof Influence];
    return <div className="parameter-field"><label htmlFor={name}>{it?fields[key]:label}</label>
      <input id={name} {...e.entry(name,String(Number(Number(value).toFixed(2))))} inputMode="decimal" min={min} max={max} step={step} aria-invalid={e.inputError?.field===key||e.inputError?.field===name}
        onBlur={e.commit} onKeyDown={event=>{if(event.key==='Enter')e.commit();}}/>
      <small>{min}–{max}</small></div>;
  }
  const adjusted=e.snapshot.accepted?.layout?.parts.filter(p=>p.movement?.limits.length).length;
  return <details className="layout-advanced"><summary>{text(e.locale,"Movement")}</summary>
    <p aria-live="polite">{points.length} {it?'di 8 punti. Un’intensità negativa inverte la direzione.':'of 8 points. Negative strength reverses direction.'}</p>
    <div className="model-actions">{points.map((point,j)=><button key={point.id} aria-pressed={j===i} disabled={!e.validDraft} onClick={()=>{e.select(j);e.setPlan(true);e.place(false);}}>{text(e.locale,"Select")} {j+1}: {point.type}</button>)}</div>
    <div className="model-actions">
      <button disabled={full||!e.validDraft} onClick={()=>e.addPoint()}>{text(e.locale,"Add point")}</button>
      <button disabled={full||!e.validDraft} aria-pressed={e.placing} onClick={()=>{e.setPlan(true);e.place(!e.placing);}}>{text(e.locale,"Place on plan")}</button>
      <button disabled={!q||full||!e.validDraft} onClick={()=>e.addPoint(q)}>{text(e.locale,"Clone point")}</button>
      <button disabled={!q||!e.validDraft} onClick={e.removeSelected}>{text(e.locale,"Remove point")}</button>
      <button disabled={!e.undo} onClick={()=>e.undo?.()}>{text(e.locale,"Undo movement")}</button>
    </div>
    {e.placing&&<p>{text(e.locale,"Click the plan to add a point. Escape cancels.")}</p>}
    {q&&<div className="parameter-grid">
      <div className="parameter-field"><label htmlFor="point-type">{text(e.locale,"Point type")}</label><select id="point-type" value={q.type} disabled={!e.validDraft} onChange={event=>{e.change(`point.${i}.type`,event.target.value);e.commit();}}>
        <option value="swirl">{text(e.locale,"Swirl")}</option><option value="magnet">{text(e.locale,"Magnet")}</option><option value="flow">{text(e.locale,"Flow")}</option></select></div>
      {input('x','Center X (mm)',-width/2,width/2,1)}{input('y','Center Y (mm)',-height/2,height/2,1)}
      {input('strength','Strength',-10,10,.1)}{input('lean','Lean',0,3,.05)}
      {q.type==='flow'?<>{input('direction','Direction (degrees)',0,360,5)}{input('bandwidth','Bandwidth (mm)',0,Math.max(width,height),10)}</>:<>
        {input('radius','Radius (mm)',20,2000,5)}{input('fade','Fade (mm)',50,2000,5)}
        {q.type==='swirl'&&input('opening','Opening',-1,1,.05)}</>}
    </div>}
    <div className="layout-policies">{Object.entries(it?{calmRing:'Solleva un anello stabile intorno ai vortici',sharpenStrongTips:'Restringi le punte più influenzate',shortenUnsupportedTips:'Limita lo spostamento laterale delle punte senza supporto'}:{calmRing:'Raise a calm ring around swirl centers',sharpenStrongTips:'Narrow strongly influenced tips',shortenUnsupportedTips:'Shorten unsupported tips by limiting lateral reach'}).map(([key,label])=><label key={key}><input type="checkbox" checked={drafts[key]==='true'} onChange={event=>{e.change(key,String(event.target.checked));e.commit();}}/>{label}</label>)}</div>
    <div className="parameter-grid">{input('movementSeed','Movement seed',1,9999,1,true)}{input('directionalJitter','Directional jitter',0,1,.01,true)}{input('maximumLeanAngle','Maximum lean (degrees)',0,60,1,true)}</div>
    {it?<p>Parti accettate modificate: {adjusted??0}. {drafts.shortenUnsupportedTips==='false'?'Limite disattivato. Le sporgenze possono richiedere supporti.':'Il limite angolare conserva l’altezza. Verifica i supporti nello slicer.'} Consulta la mappa numerata per i dettagli.</p>:<p>{adjusted??0} accepted parts adjusted. {drafts.shortenUnsupportedTips==='false'?'Angle limit off. Overhangs may need support.':'The angle limit preserves height. Check supports in your slicer.'} See the numbered plan for part details.</p>}
  </details>;
}
