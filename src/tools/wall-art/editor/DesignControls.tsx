/** Document actions and active colour slots in the settings drawer. */
import {useState} from 'react';
import {FrameControls} from './FrameControls.tsx';
import {catalogue,shortcuts,recolour} from '../model/catalogue.ts';
import type {Palette} from '../model/colour.ts';
import type {WallArtEditor} from './useWallArt.ts';

function seedExcept(old:number){return 1+(old+crypto.getRandomValues(new Uint16Array(1))[0]!%9998)%9999;}
export function DesignControls({editor}:{editor:WallArtEditor}){
  const [selection,select]=useState(0);
  const {printer}=editor.doc;
  const [draftDensity,setDensity]=useState<number>();
  const density=draftDensity??printer.density;
  function preference(axis:keyof typeof printer,input:HTMLInputElement){
    if(!editor.ready||!input.checkValidity()){input.value=String(printer[axis]);return;}
    if(input.valueAsNumber!==printer[axis])editor.record({...editor.doc,printer:{...printer,[axis]:input.valueAsNumber}});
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
    <details className="layout-advanced"><summary>Local assets</summary>
      {editor.frameDesign?.generatorVersion===6?<AssetControls key={`${result?.revision}:${editor.frameDesign.image.colour}`} editor={editor} design={editor.frameDesign}/>:<><p>Use a local SVG outline or a PNG or JPEG for relief and colour. Confirm the upgrade to start.</p><button type="button" disabled={!editor.ready} onClick={editor.upgradeAssets}>Preview asset upgrade</button></>}
    </details>
    <details className="layout-advanced"><summary>Frame</summary>
      {editor.frameDesign?<FrameControls key={result?.revision} editor={editor} design={editor.frameDesign}/>:<><p>Preview generator 5 to add a mounting frame. Your original stays accepted until you confirm.</p><button type="button" disabled={!editor.ready} onClick={editor.upgrade}>Preview frame upgrade</button></>}
    </details>
    <details className="layout-advanced"><summary>Build plate and statistics</summary>
      {editor.frameDesign?<p>Set the build plate in Frame.</p>:<>
      <div className="parameter-grid">{(['width','depth'] as const).map(axis=><label key={axis} className="parameter-field">Plate {axis} (mm)<input key={printer[axis]} required type="number" min={1} step="any" defaultValue={printer[axis]} onBlur={e=>preference(axis,e.target)}/></label>)}</div>
      <p>Project preferences. Fit and plate counts are unavailable.</p>
      </>}
      {accepted&&'palette' in accepted.definition&&result&&<>
        <h3>Last accepted model</h3>
        <p>{result.parts.length} parts · {new Set(result.parts.map(part=>part.material?.slot)).size} of {accepted.definition.palette.bandCount} colours used · {result.budget.triangles} triangles</p>
        <p>Nominal: {accepted.definition.parameters.width} × {accepted.definition.parameters.height} mm. Actual X × Y × Z: {result.bounds.max.map((v,i)=>(v-result.bounds.min[i]!).toFixed(2)).join(' × ')} mm.</p>
        <label className="parameter-field">Density (g/cm³)<input key={printer.density} required type="number" min={0.5} max={3} step="any" defaultValue={printer.density} onChange={e=>setDensity(e.target.validity.valid?e.target.valueAsNumber:NaN)} onBlur={e=>{setDensity(undefined);preference('density',e.target);}}/></label>
        <p>Decorative: {(volume/1000).toFixed(2)} cm³. Weight: {Number.isFinite(density)?`${(volume*density/1000).toFixed(2)} g`:'unavailable'}. {accepted.layout?.frame?'Frame weight shown separately.':'No frame.'}</p>
        <p>Solid-material estimate; excludes infill changes, supports, brim, purge and waste.</p>
      </>}
    </details>
    <details className="layout-advanced"><summary>Design and presets</summary>
      <p>Baseline: {editor.baseline.name}</p>
      <div className="model-actions">
        <button disabled={!editor.ready} onClick={()=>{if(window.confirm('Start a new 500 mm design? Unsaved changes will be lost.'))editor.newDesign();}}>New design</button>
        <button disabled={!editor.ready} onClick={randomDesign}>Random design</button>
        <button disabled={!editor.ready} onClick={()=>editor.preset(editor.baseline,true)}>Reset design</button>
        {(Object.keys(editor.sections) as (keyof typeof editor.sections)[]).map(section=><button key={section} disabled={!editor.ready} onClick={()=>editor.resetSection(section)}>Reset {section}</button>)}
        <button disabled={!editor.ready||!editor.undoEdit} onClick={()=>editor.undoEdit?.()}>Undo edit</button>
      </div>
      <h3>Starters</h3><div className="model-actions">{shortcuts.map(id=>{
        const item=catalogue.find(q=>q.id===id)!;
        return <button key={id} disabled={!editor.ready} onClick={()=>recipe(item)}>Start {item.title}</button>;
      })}</div>
      <details><summary>All 23 presets</summary>{['Movement','Shape','Surface'].map((name,i)=><section key={name}>
        <h3>{name}</h3><div className="model-actions">{catalogue.filter(q=>q.id.startsWith('MSF'[i]!)).map(item=><button key={item.id} disabled={!editor.ready} onClick={()=>recipe(item)}>{item.id} · {item.title}</button>)}</div>
      </section>)}</details>
      {editor.fallback&&<button onClick={editor.fallback}>Use preset size</button>}
    </details>
    <details className="layout-advanced"><summary>Colours</summary>
      <div className="parameter-grid">
        <label className="parameter-field">Bands<select value={p.bandCount} onChange={e=>update({bandCount:Number(e.target.value)})}>{p.colours.map((_,i)=><option key={i}>{i+1}</option>)}</select></label>
        <label className="parameter-field">Assignment<select value={p.assignment} onChange={e=>update({assignment:e.target.value as Palette['assignment']})}>{['height','gradient','random'].map(mode=><option key={mode}>{mode}</option>)}</select></label>
        {p.assignment==='gradient'&&<label className="parameter-field">Gradient angle ({p.gradientAngle}°)<input type="range" min={0} max={360} step={5} value={p.gradientAngle} onChange={e=>update({gradientAngle:Number(e.target.value)})}/></label>}
        <label className="parameter-field">Colour seed<input key={p.colourSeed} type="number" min={1} max={9999} defaultValue={p.colourSeed} onBlur={e=>{update({colourSeed:e.target.valueAsNumber});e.target.value=String(p.colourSeed);}}/></label>
      </div>
      <div className="model-actions">{p.colours.slice(0,p.bandCount).map((colour,i)=><button key={i} aria-pressed={index===i} onClick={()=>select(i)}><span aria-hidden="true" style={{color:colour}}>■</span> Band {i+1}</button>)}</div>
      <div className="parameter-grid" key={`${index}:${p.colours[index]}:${p.labels[index]}`}>
        <label className="parameter-field">Hex colour<input defaultValue={p.colours[index]} onBlur={e=>{const colours=p.colours.slice();colours[index]=e.target.value.toUpperCase();update({colours});e.target.value=p.colours[index]!;}}/></label>
        <label className="parameter-field">Filament label<input defaultValue={p.labels[index]} onBlur={e=>{const labels=p.labels.slice();labels[index]=e.target.value;update({labels});e.target.value=p.labels[index]!;}}/></label>
      </div>
      <div className="model-actions">
        {['Clay and blue','Sandstone','Lagoon'].map((name,i)=><button key={name} onClick={()=>update(recolour(p,i))}>{name}</button>)}
        <button onClick={()=>update({colours:swap(p.colours),labels:swap(p.labels)})}>Reverse colours</button>
        <button onClick={()=>{const colourSeed=seedExcept(p.colourSeed);update(recolour({...p,colourSeed},(colourSeed-1)%3));}}>Random palette</button>
        <button onClick={()=>update({colourSeed:seedExcept(p.colourSeed)})}>Random assignment seed</button>
        <button onClick={()=>update(editor.baseline.design.palette)}>Reset colours</button>
      </div>
    </details>
  </>;
}
import {AssetControls} from './AssetControls.tsx';
