/** Shortcuts edit the same validated drafts as Advanced. */
import {useState} from 'react';
import type {WallArtEditor} from './useWallArt.ts';
import {newInfluence,type Influence} from '../model/parameters-v4.ts';
import {OUTLINES,LAYOUTS} from '../model/parameters-v2.ts';

const styles=[
  ['Spikes','Punte','dome',10,[14,27,14]],
  ['Crystal','Cristallo','random',38,[25,12,21]],
  ['Waves','Onde','wave',76,[10,18,26]],
  ['Blocks','Blocchi','ridges',100,[20,26,14]],
] as const;
const colours=[['Ivory','Avorio','#E5E0D5'],['Clay','Argilla','#C16D51'],['Gold','Oro','#D9A45B'],['Sage','Salvia','#779581'],['Ocean','Oceano','#245A81'],['Graphite','Grafite','#454752']] as const;

export function QuickDesign({editor:e}:{editor:WallArtEditor}){
  const {drafts:d,quickPalette:palette}=e,it=e.locale==='it';
  const [custom,setCustom]=useState(false);
  const [vary,setVary]=useState([true,false,false,false]);
  const [previous,remember]=useState<{draft:typeof d;palette:typeof palette;project:string}|null>(null);
  const {blockId:id,editBlock,commit,change}=e,edit=e.blocks[id];
  const ratio=edit?.topRatio===undefined?Number(d.topRatio):Math.round(edit.topRatio*100);
  const p=e.validDraft?.generatorVersion===4?e.validDraft.parameters:null;
  const current=e.cells?.find(part=>part.id===id);
  const height=edit?.height??(current?Math.round(current.mesh.positions.reduce((z,v,i)=>i%3===2?Math.max(z,v):z,0)-(p?.plinthEnabled?p.baseThickness:0)):0);
  const range=(label:string,value:number,min:number,max:number,step:number,unit:string,set:(n:number)=>void,key?:string)=><label>
    <span className="quick-label"><strong>{label}</strong><span>{value}{unit}</span></span>
    <input id={key} aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={ev=>set(ev.target.valueAsNumber)} onPointerUp={commit} onKeyUp={commit} onBlur={commit}/></label>;
  const sizes=[250,350,450];
  const other=custom||d.width!==d.height||!sizes.includes(Number(d.width));
  function choose(index:number,shuffle=false){
    const [,,family,ratio]=styles[index]!;
    if(id){editBlock({family,topRatio:ratio/100,concavity:1},true);return;}
    e.change('family',family);e.change('topRatio',String(ratio));e.change('concavity','1');
    if(shuffle){e.change('depth',String(15+Math.floor(Math.random()*60)));e.change('surfaceSeed',String(1+Math.floor(Math.random()*9999)));}
    if(!shuffle)e.commit();
  }
  function randomize(){
    if(!p)return;
    if(vary[3]&&Object.keys(e.blocks).length)return;
    remember({draft:d,palette,project:e.doc.projectId});
    if(vary[0])choose(Math.floor(Math.random()*styles.length),true);
    if(vary[2])change('points',JSON.stringify([{...newInfluence(p,'quick'),type:'flow',direction:Math.floor(Math.random()*360)}]));
    if(vary[3])change('outline',OUTLINES[Math.floor(Math.random()*OUTLINES.length)]!);
    commit();
    if(vary[1]&&palette)e.setPalette({...palette,bandCount:3,colours:[...Array.from({length:3},(_,i)=>colours[i*2+Math.floor(Math.random()*2)]![2]),...palette.colours.slice(3)]});
  }
  return <div className="quick-design">
    {e.cells&&<div className="quick-label"><select aria-label={it?'Modifica':'Editing'} value={id} onChange={ev=>e.pickBlock(ev.target.value)}>
      <option value="">{it?'Tutti i blocchi':'All blocks'}</option>{e.cells.map((part,i)=><option key={part.id} value={part.id}>{it?'Blocco':'Block'} #{'mapNumber' in part?String(part.mapNumber):i+1}{e.blocks[part.id]?' •':''}</option>)}
    </select>{id?<button onClick={()=>e.pickBlock('')}>{it?'Fine':'Done'}</button>:<button disabled={!p||!vary.some(Boolean)||Boolean(vary[3]&&Object.keys(e.blocks).length)} onClick={randomize}>{it?'Casuale':'Randomize'}</button>}</div>}
    <strong>{it?'Stile':'Style'}</strong>
    <div className="quick-row">{styles.map(([name,local,family,tip,heights],i)=>{
      const active=(edit?.family??d.family)===family;
      return <button key={name} onClick={()=>choose(i)} aria-pressed={active}>
      <svg viewBox="0 0 54 34" aria-hidden="true">{heights.map((h,j)=>{
        const x=11+j*16,y=30-h,t=(active?ratio:tip)*.08;
        return <g key={j} fill="currentColor"><path opacity=".42" d={`M${x-8} 28 L${x-t} ${y-2} L${x} ${y+1} V32Z`}/><path d={`M${x+8} 28 L${x+t} ${y-2} L${x} ${y+1} V32Z`}/><path opacity=".2" d={`M${x-t} ${y-2} l${t} -3 ${t} 3 -${t} 3Z`}/></g>;
      })}</svg>{it?local:name}</button>;})}</div>
    {id?range(it?'Altezza blocco':'Block height',height,2,120,1,' mm',n=>editBlock({height:n})):range(it?'Altezza rilievo':'Relief height',Number(d.depth)||0,0,200,1,' mm',n=>change('depth',String(n)),'quick-height')}
    {range(it?'Punta':'Sharpness',100-ratio,0,90,1,'%',n=>id?editBlock({topRatio:(100-n)/100}):change('topRatio',String(100-n)))}
    {range(it?'Curvatura':'Curvature',edit?.concavity??Number(d.concavity),1,4,.1,'',n=>id?editBlock({concavity:n}):change('concavity',String(n)))}
    {palette&&<><strong>{it?'Colore':'Colour'}</strong><div className="quick-row swatches">{colours.map(([name,local,hex])=><button key={hex} aria-label={it?local:name} title={it?local:name} aria-pressed={id?current?.material?.colour===hex:palette.bandCount===1&&palette.colours[0]===hex} onClick={()=>id?editBlock({colour:hex},true):e.paint(hex)}><span style={{background:hex}}/></button>)}
      <input aria-label={it?'Colore personalizzato':'Custom colour'} type="color" value={(id?current?.material?.colour:palette.colours[0])??'#FFFFFF'} onChange={event=>{const colour=event.target.value.toUpperCase();if(id)editBlock({colour},true);else e.paint(colour);}}/></div></>}
    {id?<button disabled={!edit} onClick={()=>editBlock(null,true)}>{it?'Ripristina blocco':'Reset block'}</button>:<>
    {palette&&<details><summary>{it?'Tavolozza':'Palette'} · {palette.bandCount===1?(it?'Uniforme':'Solid'):palette.assignment}</summary>
      <div className="quick-row">{Object.entries({Ocean:['#245A81','#42A6A0','#E5E0D5'],Forest:['#25413A','#779581','#D7D0AB'],Sunset:['#872F4B','#C16D51','#F7D29D']}).map(([name,swatches])=><button key={name} onClick={()=>e.setPalette({...palette,bandCount:3,colours:[...swatches,...palette.colours.slice(3)]})}><svg viewBox="0 0 60 12" aria-hidden="true">{swatches.map((fill,i)=><rect key={fill} x={20*i} width="20" height="12" fill={fill}/>)}</svg>{name}</button>)}</div>
      <div className="quick-row">{(['height','gradient','random'] as const).map(mode=><button key={mode} aria-pressed={palette.bandCount>1&&palette.assignment===mode} onClick={()=>e.setPalette({...palette,assignment:mode,bandCount:Math.max(3,palette.bandCount)})}>{mode}</button>)}</div>
      {palette.bandCount>1&&<div className="quick-row">{palette.colours.slice(0,palette.bandCount).map((v,i)=><input key={i} aria-label={`Band ${i+1}`} type="color" value={v} onChange={ev=>e.setPalette({...palette,colours:palette.colours.map((c,j)=>i===j?ev.target.value.toUpperCase():c)})}/>)}</div>}
    </details>}
    {p&&<Motion editor={e} panel={p}/>}
    <details><summary>{it?'Forma e griglia':'Frame & layout'} · {d.outline}</summary>
    {e.snapshot.accepted?.definition.modelSchemaVersion===5&&<button disabled={!e.ready} onClick={e.upgrade}>{it?'Anteprima cornice fisica':'Preview mounting frame upgrade'}</button>}
    {e.snapshot.accepted?.definition.modelSchemaVersion===9&&<small>{it?'La cornice fisica non supporta le modifiche individuali.':'Mounting frames are unavailable with individual block edits.'}</small>}
    {(['outline','layout'] as const).map(key=><label className="quick-label" key={key}>{key==='outline'?(it?'Sagoma':'Silhouette'):(it?'Griglia':'Layout')}<select value={d[key]} onChange={ev=>{change(key,ev.target.value);commit();}}>{(key==='outline'?OUTLINES:LAYOUTS).map(v=><option key={v}>{v}</option>)}</select></label>)}
    <div className="quick-label"><strong>{it?'Dimensioni':'Size'}</strong><span>{d.width} × {d.height} mm</span></div>
    <div className="quick-row">{sizes.map((size,i)=><button key={size} aria-pressed={!other&&Number(d.width)===size} onClick={()=>{setCustom(false);e.shortcut(size,size);}}>{(it?['Piccolo','Medio','Grande']:['Small','Medium','Large'])[i]}</button>)}<button aria-pressed={other} onClick={()=>setCustom(true)}>{it?'Manuale':'Custom'}</button></div>
    {other&&<div className="parameter-grid">{['width','height'].map((name,i)=><label className="parameter-field" key={name}>{(it?['Larghezza','Altezza']:['Width','Height'])[i]} (mm)<input {...e.entry(name)} onBlur={e.commit} onKeyDown={ev=>{if(ev.key==='Enter')e.commit();}}/></label>)}</div>}
    {range(it?'Densità':'Density',250-Number(d.pitch),50,200,1,'',n=>change('pitch',String(250-n)))}
    {range(it?'Distanza':'Spacing',Number(d.gap),2.5,6,.1,' mm',n=>change('gap',String(n)))}
    </details>
    <details><summary>{it?'Opzioni casuali':'Randomize options'}</summary>
      {(it?['Forma','Colori','Movimento','Sagoma']:['Shape','Colours','Movement','Silhouette']).map((name,i)=><label key={name}><input type="checkbox" checked={vary[i]} onChange={()=>setVary(vary.map((v,j)=>i===j?!v:v))}/>{name}</label>)}
      {vary[3]&&Object.keys(e.blocks).length>0&&<small>{it?'Deseleziona Sagoma per conservare le modifiche locali.':'Uncheck Silhouette to keep block edits.'}</small>}
      <button disabled={!previous||previous.project!==e.doc.projectId} onClick={()=>{
        if(!previous)return;
        for(const k of ['family','topRatio','concavity','depth','surfaceSeed','points','outline'])change(k,previous.draft[k]!);
        commit();if(previous.palette)e.setPalette(previous.palette);remember(null);
      }}>{it?'Annulla variazione':'Undo variation'}</button>
    </details></>}
  </div>;
}

function Motion({editor:e,panel}:{editor:WallArtEditor;panel:{width:number;height:number}}){
  const it=e.locale==='it',q=e.points[0];
  const update=(patch:Partial<Influence>)=>e.change('points',JSON.stringify([{...q,...patch},...e.points.slice(1)]));
  const modes=it?['Nessuno','Vento','Attrai','Respingi','Vortice']:['None','Wind','Attract','Repel','Vortex'];
  const index=!q?0:q.type==='flow'?1:q.type==='swirl'?4:q.strength<0?3:2;
  return <details><summary>{it?'Movimento':'Movement'} · {modes[index]}</summary>
    <div className="quick-row">{modes.map((name,i)=><button key={name} aria-pressed={i===index} onClick={()=>{
      if(!i)e.change('points','[]');else update({...newInfluence(panel,q?.id??'quick'),type:i===1?'flow':i===4?'swirl':'magnet',strength:i===3?-.5:.5,opening:0});e.commit();
    }}>{name}</button>)}</div>
    {q&&<>{(['strength',q.type==='flow'?'direction':'radius'] as const).map(k=><label key={k}>{k} · {Math.abs(q[k])}<input type="range" min={k==='radius'?20:0} max={k==='radius'?Math.max(500,q.radius):k==='strength'?3:360} step={k==='strength'?.05:1} value={Math.abs(q[k])} onChange={ev=>update({[k]:ev.target.valueAsNumber*(k==='strength'&&index===3?-1:1)})} onPointerUp={e.commit} onKeyUp={e.commit} onBlur={e.commit}/></label>)}
      {q.type!=='flow'&&<><button className="motion-pad" aria-label={it?'Centro':'Movement centre'} style={{backgroundPosition:`${50+100*q.x/panel.width}% ${50-100*q.y/panel.height}%`}} onPointerDown={ev=>{ev.currentTarget.setPointerCapture(ev.pointerId);const r=ev.currentTarget.getBoundingClientRect();update({x:panel.width*((ev.clientX-r.left)/r.width-.5),y:panel.height*(.5-(ev.clientY-r.top)/r.height)});}} onPointerMove={ev=>{if(ev.currentTarget.hasPointerCapture(ev.pointerId)){const r=ev.currentTarget.getBoundingClientRect(),clamp=(t:number)=>Math.max(-.5,Math.min(.5,t));update({x:panel.width*clamp((ev.clientX-r.left)/r.width-.5),y:panel.height*clamp(.5-(ev.clientY-r.top)/r.height)});}}} onPointerUp={e.commit} onKeyDown={ev=>{if(ev.key.startsWith('Arrow')){ev.preventDefault();update({x:Math.min(panel.width/2,Math.max(-panel.width/2,q.x+5*(Number(ev.key==='ArrowRight')-Number(ev.key==='ArrowLeft')))),y:Math.min(panel.height/2,Math.max(-panel.height/2,q.y+5*(Number(ev.key==='ArrowUp')-Number(ev.key==='ArrowDown'))))});}}} onKeyUp={e.commit}/><small>{it?'Trascina il centro':'Drag the centre or use arrow keys'}</small></>}
    </>}
  </details>;
}
