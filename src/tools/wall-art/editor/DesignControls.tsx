import {text} from './messages.ts';
import {DecimalField} from './DecimalField.tsx';
/** Document actions and active colour slots in the settings drawer. */
import {useState} from 'react';
import {FrameControls} from './FrameControls.tsx';
import {materials,binding} from '../integrations/materials.ts';
import {catalogue,shortcuts,recolour} from '../model/catalogue.ts';
import type {Palette} from '../model/colour.ts';
import type {WallArtEditor} from './useWallArt.ts';

function seedExcept(old:number){return 1+(old+crypto.getRandomValues(new Uint16Array(1))[0]!%9998)%9999;}
export function DesignControls({editor}:{editor:WallArtEditor}){
  const [selection,select]=useState(0);
  const {printer}=editor.doc;
  const [draft,setDraft]=useState<Partial<typeof printer>>({});
  const density=draft.density??printer.density;
  const it=editor.locale==='it';
  function preference(axis:keyof typeof printer){
    const min=axis==='density'?0.5:1,max=axis==='density'?3:Infinity;
    const n=draft[axis]??printer[axis];
    return <DecimalField key={printer[axis]} locale={editor.locale} value={n} min={min} max={Number.isFinite(max)?max:undefined} step="any"
      change={value=>setDraft({[axis]:value})} commit={()=>{
        setDraft({});
        if(editor.ready&&Number.isFinite(n)&&n>=min&&n<=max&&n!==printer[axis])editor.record({...editor.doc,printer:{...printer,[axis]:n}});
      }}/>;
  }
  const accepted=editor.snapshot.accepted;
  const result=accepted?.result;
  const volume=result?.parts.reduce((sum,part)=>sum+(part.meshVolume??part.volume),0)??0;
  const p=editor.palette;
  if(!p)return null;
  const index=Math.min(selection,p.bandCount-1);
  const update=(patch:Partial<Palette>)=>editor.recolour({...p,...patch});
  const swap=(values:string[])=>[...values.slice(0,p.bandCount).reverse(),...values.slice(p.bandCount)];
  const recipe=(item:typeof catalogue[number],prefix='')=>editor.preset({name:prefix+item.title,design:item.definition});
  function randomDesign(){
    const seed=seedExcept(0),item=catalogue[(seed-1)%catalogue.length]!;
    if(window.confirm(`Replace layout, shape, surface, movement and palette with ${item.title}? Keep the panel size.`))recipe(item,`Random ${seed}: `);
  }
  return <>
    {editor.snapshot.accepted?.definition.modelSchemaVersion===9?<p>{editor.locale==='it'?'I progetti con modifiche individuali non supportano cornici fisiche o immagini locali.':'Individual block projects do not support mounting frames or local assets.'}</p>:<>
    <details className="layout-advanced"><summary>{text(editor.locale,"Local assets")}</summary>
      {editor.frameDesign?.generatorVersion===6?<AssetControls key={`${result?.revision}:${editor.frameDesign.image.colour}`} editor={editor} design={editor.frameDesign}/>:<><p>{editor.locale==='it'?"Usa un file SVG locale per il contorno o un’immagine PNG o JPEG per il rilievo e il colore. Conferma l’aggiornamento per iniziare.":"Use a local SVG outline or a PNG or JPEG for relief and colour. Confirm the upgrade to start."}</p><button type="button" disabled={!editor.ready} onClick={editor.upgradeAssets}>{text(editor.locale,"Preview asset upgrade")}</button></>}
    </details>
    <details className="layout-advanced"><summary>{text(editor.locale,"Frame")}</summary>
      {editor.frameDesign?<FrameControls key={result?.revision} editor={editor} design={editor.frameDesign}/>:<><p>{editor.locale==='it'?"Apri l’anteprima del generatore 5 per aggiungere una cornice di montaggio. Il progetto originale resta attivo fino alla conferma.":"Preview generator 5 to add a mounting frame. Your original stays accepted until you confirm."}</p><button type="button" disabled={!editor.ready} onClick={editor.upgrade}>{text(editor.locale,"Preview frame upgrade")}</button></>}
    </details>
    </>}
    <details className="layout-advanced"><summary>{text(editor.locale,"Build plate and statistics")}</summary>
      {editor.frameDesign?<p>{text(editor.locale,"Set the build plate in Frame.")}</p>:<>
      <div className="parameter-grid">{(['width','depth'] as const).map(axis=><label key={axis} className="parameter-field">{text(editor.locale,"Plate")} {it?(axis==='width'?'larghezza':'profondità'):axis} (mm){preference(axis)}</label>)}</div>
      <p>{text(editor.locale,"Project preferences. Fit and plate counts are unavailable.")}</p>
      </>}
      {accepted&&'palette' in accepted.definition&&result&&<>
        <h3>{text(editor.locale,"Last accepted model")}</h3>
        <p>{result.parts.length} parts · {new Set(result.parts.map(part=>part.material?.slot)).size} of {accepted.definition.palette.bandCount} colours used · {result.budget.triangles} triangles</p>
        <p>{text(editor.locale,"Nominal:")} {accepted.definition.parameters.width} × {accepted.definition.parameters.height} mm. Actual X × Y × Z: {result.bounds.max.map((v,i)=>(v-result.bounds.min[i]!).toFixed(2)).join(' × ')} mm.</p>
        <label className="parameter-field">{text(editor.locale,"Density (g/cm³)")}{preference('density')}</label>
        <p>{text(editor.locale,"Decorative:")} {(volume/1000).toFixed(2).replace('.',it?',':'.')} cm³. {it?'Peso':'Weight'}: {density>=.5&&density<=3?`${(volume*density/1000).toFixed(2).replace('.',it?',':'.')} g`:it?'non disponibile':'unavailable'}. {accepted.layout?.frame?(it?'Peso del telaio indicato a parte.':'Frame weight shown separately.'):(it?'Nessun telaio.':'No frame.')}</p>
        <p>Solid-material estimate; excludes infill changes, supports, brim, purge and waste.</p>
      </>}
    </details>
    <details className="layout-advanced"><summary>{text(editor.locale,"Design and presets")}</summary>
      <p>{text(editor.locale,"Baseline:")} {editor.baseline.name}</p>
      <div className="model-actions">
        <button disabled={!editor.ready} onClick={()=>{if(window.confirm(it?'Nuovo progetto 5 × 5 (250 mm)? Le modifiche non salvate andranno perse.':'Start a new 5 × 5 design (250 mm)? Unsaved changes will be lost.'))editor.newDesign();}}>{text(editor.locale,"New design")}</button>
        <button disabled={!editor.ready} onClick={randomDesign}>{text(editor.locale,"Random design")}</button>
        <button disabled={!editor.ready} onClick={()=>editor.preset(editor.baseline,true)}>{text(editor.locale,"Reset design")}</button>
        {(Object.keys(editor.sections) as (keyof typeof editor.sections)[]).map(section=><button key={section} disabled={!editor.ready} onClick={()=>editor.resetSection(section)}>{text(editor.locale,"Reset")} {section}</button>)}
        <button disabled={!editor.ready||!editor.undoEdit} onClick={()=>editor.undoEdit?.()}>{text(editor.locale,"Undo edit")}</button>
      </div>
      <h3>{text(editor.locale,"Starters")}</h3><div className="model-actions">{shortcuts.map(id=>{
        const item=catalogue.find(q=>q.id===id)!;
        return <button key={id} disabled={!editor.ready} onClick={()=>recipe(item)}>{text(editor.locale,"Start")} {item.title}</button>;
      })}</div>
      <details><summary>{text(editor.locale,"All 23 presets")}</summary>{['Movement','Shape','Surface'].map((name,i)=><section key={name}>
        <h3>{name}</h3><div className="model-actions">{catalogue.filter(q=>q.id.startsWith('MSF'[i]!)).map(item=><button key={item.id} disabled={!editor.ready} onClick={()=>recipe(item)}>{item.id} · {item.title}</button>)}</div>
      </section>)}</details>
      {editor.fallback&&<button onClick={editor.fallback}>{text(editor.locale,"Use preset size")}</button>}
    </details>
    <details className="layout-advanced"><summary>{text(editor.locale,"Colours")}</summary>
      <div className="parameter-grid">
        <label className="parameter-field">{text(editor.locale,"Bands")}<select value={p.bandCount} onChange={e=>update({bandCount:Number(e.target.value)})}>{p.colours.map((_,i)=><option key={i}>{i+1}</option>)}</select></label>
        <label className="parameter-field">{text(editor.locale,"Assignment")}<select value={p.assignment} onChange={e=>update({assignment:e.target.value as Palette['assignment']})}>{['height','gradient','random'].map(mode=><option key={mode}>{mode}</option>)}</select></label>
        {p.assignment==='gradient'&&<label className="parameter-field">{text(editor.locale,"Gradient angle (")}{p.gradientAngle}°)<input type="range" min={0} max={360} step={5} value={p.gradientAngle} onChange={e=>update({gradientAngle:Number(e.target.value)})}/></label>}
        <label className="parameter-field">{text(editor.locale,"Colour seed")}<input key={p.colourSeed} type="number" min={1} max={9999} defaultValue={p.colourSeed} onBlur={e=>{update({colourSeed:e.target.valueAsNumber});e.target.value=String(p.colourSeed);}}/></label>
      </div>
      <div className="model-actions">{p.colours.slice(0,p.bandCount).map((colour,i)=><button key={i} aria-pressed={index===i} onClick={()=>select(i)}><span aria-hidden="true" style={{color:colour}}>■</span> Band {i+1}</button>)}</div>
      {editor.frameDesign?.modelSchemaVersion===7&&<button disabled={!editor.ready} onClick={editor.upgradeMaterials}>{text(editor.locale,"Upgrade to schema 8 for material selection")}</button>}
      {editor.frameDesign?.modelSchemaVersion===8&&<><Materials editor={editor} index={index}/><Materials editor={editor}/></>}
      <div className="parameter-grid" key={`${index}:${p.colours[index]}:${p.labels[index]}`}>
        <label className="parameter-field">{text(editor.locale,"Hex colour")}<input defaultValue={p.colours[index]} onBlur={e=>{const colours=p.colours.slice();colours[index]=e.target.value.toUpperCase();update({colours});e.target.value=p.colours[index]!;}}/></label>
        <label className="parameter-field">{text(editor.locale,"Filament label")}<input defaultValue={p.labels[index]} onBlur={e=>{const labels=p.labels.slice();labels[index]=e.target.value;update({labels});e.target.value=p.labels[index]!;}}/></label>
      </div>
      <div className="model-actions">
        {['Clay and blue','Sandstone','Lagoon'].map((name,i)=><button key={name} onClick={()=>update(recolour(p,i))}>{name}</button>)}
        <button onClick={()=>update({colours:swap(p.colours),labels:swap(p.labels)})}>{text(editor.locale,"Reverse colours")}</button>
        <button onClick={()=>{const colourSeed=seedExcept(p.colourSeed);update(recolour({...p,colourSeed},(colourSeed-1)%3));}}>{text(editor.locale,"Random palette")}</button>
        <button onClick={()=>update({colourSeed:seedExcept(p.colourSeed)})}>{text(editor.locale,"Random assignment seed")}</button>
        <button onClick={()=>update(editor.baseline.design.palette)}>{text(editor.locale,"Reset colours")}</button>
      </div>
    </details>
  </>;
}
import {AssetControls} from './AssetControls.tsx';

function Materials({editor,index}:{editor:WallArtEditor;index?:number}){
  const d=editor.frameDesign;
  if(d?.modelSchemaVersion!==8)return null;
  const selected=index===undefined?d.bindings.frame:d.bindings.bands[index];
  function choose(m:typeof materials[number]){
    if(d?.modelSchemaVersion!==8)return;
    const p=structuredClone(d.palette),b=structuredClone(d.bindings);
    if(index===undefined){p.frameColour=m.previewColour;b.frame=binding(m);}
    else{p.colours[index]=m.previewColour;p.labels[index]=m.displayName;b.bands[index]=binding(m);}
    editor.recolour(p,b);
  }
  return <fieldset disabled={!editor.ready}><legend>{index===undefined?'Frame':`Band ${index+1}`} material · {selected?.label??'Custom'}</legend>
    <p>{text(editor.locale,"Approximate colours. Check the filament before printing.")}</p>
    {selected&&selected.catalogueVersion!=='1'&&<p>{text(editor.locale,"Material profile unavailable; using saved colour")}</p>}
    {(['standard-pla','matte-pla'] as const).map(f=>{
      const entries=materials.filter(m=>m.family===f);
      const active=entries.find(m=>selected?.catalogueVersion==='1'&&m.materialId===selected.materialId);
      return <details key={f}><summary>{f==='standard-pla'?'Standard':'Matte'} PLA ({entries.length}){active&&` · ${active.displayName}`}</summary>
        <div className="model-actions">{entries.map(m=><button key={m.materialId} aria-pressed={m===active} onClick={()=>choose(m)}><span aria-hidden="true" style={{color:m.previewColour}}>■</span> {m.displayName}</button>)}</div>
      </details>;
    })}</fieldset>;
}
