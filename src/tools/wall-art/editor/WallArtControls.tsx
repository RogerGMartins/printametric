import {italianFailure,text} from './messages.ts';
/** Versioned model controls in the settings column. */
import { PARAMETER_NAMES, PARAMETER_RULES } from '../model/parameters.ts';
import { NUMERIC_NAMES_V2, NUMERIC_RULES_V2, OUTLINES, LAYOUTS, SIZE_SHORTCUTS } from '../model/parameters-v2.ts';
import type { WallArtEditor } from './useWallArt.ts';
import { SurfaceShapeControls } from './SurfaceShapeControls.tsx';
import { MovementControls } from './MovementControls.tsx';
import { DesignControls } from './DesignControls.tsx';
import {decimalError} from './definition-drafts.ts';
import {ProjectsDialog} from './ProjectsDialog.tsx';
import {QuickDesign} from './QuickDesign.tsx';

const layoutNames={rectangle:'Rettangolo',ellipse:'Ellisse',hexagon:'Esagono',arch:'Arco',irregular:'Irregolare',hexagonal:'Esagonale',square:'Quadrata',triangular:'Triangolare',radial:'Radiale'};
const fields:Record<string,string>={width:'Larghezza',height:'Altezza',pitch:'Passo',gap:'Distanza',seed:'Seme della disposizione',engravingDepth:'Profondità incisione',numeralRatio:'Dimensione numeri',topRatio:'Dimensione superiore',reliefHeight:'Altezza rilievo',baseThickness:'Spessore base'};

export function WallArtControls({ editor,children }: { editor: WallArtEditor;children?:React.ReactNode }) {
  const { snapshot, drafts, inputError } = editor;
  const it=editor.locale==='it';
  const error = inputError ?? snapshot.error;
  const advanced = ['pitch','gap','seed','engravingDepth','numeralRatio'];
  const numericFields = (names: readonly string[]) => <div className="parameter-grid">{names.map(name => {
    const rule = editor.version===1?PARAMETER_RULES[name as keyof typeof PARAMETER_RULES]:NUMERIC_RULES_V2[name as keyof typeof NUMERIC_RULES_V2];
    const inactive = editor.version<3&&(name==='topRatio'&&Number(drafts.reliefHeight)===0||name==='numeralRatio'&&Number(drafts.engravingDepth)===0);
    return <div className="parameter-field" key={name}>
      <label htmlFor={`wall-art-${name}`}>{it?fields[name]??rule.label:name==='seed'&&editor.version>=3?'Layout seed':rule.label}{rule.unit&&<span> ({rule.unit})</span>}</label>
      <input id={`wall-art-${name}`} {...editor.entry(name)} min={rule.min} max={rule.max} step="any" inputMode={name==='seed'?'numeric':'decimal'}
        disabled={inactive} aria-invalid={error?.field===name}
        aria-describedby={`wall-art-${name}-hint${error?.field===name?' wall-art-error':''}`}
        onBlur={editor.commit}
        onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();editor.commit();}}}/>
      <small id={`wall-art-${name}-hint`}>{inactive?name==='numeralRatio'?'Inactive when engraving depth is 0.':'Inactive when relief height is 0.':name==='seed'?editor.version!==1&&drafts.layout==='irregular'?'1–9999 · Repeats irregular cell placement. Does not change the surface field at a fixed location; different cells can sample different heights.':'1–9999 · No visible effect in this layout.':`${rule.min}–${rule.max}${name==='topRatio'?' · X direction only':''}`}</small>
    </div>;
  })}</div>;
  return <section className="settings-group wall-art-controls" aria-labelledby="wall-art-controls-title">
    <h2 id="wall-art-controls-title" tabIndex={-1}>{editor.version>=3?it?'Forma e superficie':'Shape and surface':it?'Motivo a lame':'Blade pattern'}</h2>
    {editor.version===4&&<QuickDesign editor={editor}/>}
    <ProjectsDialog editor={editor}/>
    <details className="design-advanced" open={editor.version!==4||undefined}><summary>{it?'Avanzate':'Advanced'}</summary>
    {it?<p>Generatore {editor.version} · Premi Invio o esci dal campo per aggiornare. Usa la virgola per i decimali.</p>:<p>Generator {editor.version} · {editor.version===1?'Original blade geometry.':editor.version===2?'Clipped layouts with underside identification.':'Native shape and surface relief.'} Enter or leave a field to update.</p>}
    {editor.palette?<DesignControls editor={editor}/>:snapshot.accepted&&<div className="model-actions"><button type="button" disabled={!editor.ready} onClick={editor.upgrade}>{editor.version===4?(it?'Anteprima aggiornamento colore':'Preview colour upgrade'):(it?'Anteprima aggiornamento al generatore 4':'Preview upgrade to generator 4')}</button>{it?<p>Il progetto originale resta attivo fino alla conferma. {editor.version===4?'Aggiungi la tavolozza predefinita.':'Il movimento inizia senza punti.'}{editor.version<3?' La rastremazione ora agisce su entrambi gli assi.':''}{editor.version===1?' Questo aggiornamento non aggiunge incisioni sul retro.':''}</p>:<p>Your original design stays accepted until you confirm. {editor.version===4?'Add the default palette.':'Movement starts with no points.'}{editor.version<3?' Top taper now changes both axes.':''}{editor.version===1?' This direct upgrade adds no underside marks.':''}</p>}</div>}
    {editor.version>=3&&<SurfaceShapeControls editor={editor}/>}
    {editor.version===4&&<MovementControls editor={editor}/>}
    {editor.version>=3&&<h3>{it?'Disposizione e identificazione':'Layout and identification'}</h3>}
    {editor.version!==1&&<><div className="model-actions" aria-label={it?'Dimensioni del pannello':'Panel size shortcuts'}>{SIZE_SHORTCUTS.map(([width,height])=><button type="button" key={`${width}-${height}`} onClick={()=>editor.shortcut(width,height)}>{width} × {height} mm</button>)}</div>
      <div className="parameter-grid">{(['outline','layout'] as const).map(name=><div className="parameter-field" key={name}><label htmlFor={`wall-art-${name}`}>{name==='outline'?(it?'Contorno':'Outline'):(it?'Disposizione celle':'Cell layout')}</label><select id={`wall-art-${name}`} value={drafts[name]} onChange={event=>{editor.change(name,event.target.value);editor.commit();}}>{(name==='outline'?OUTLINES:LAYOUTS).map(value=><option key={value} value={value}>{it?layoutNames[value]:value[0]!.toUpperCase()+value.slice(1)}</option>)}</select></div>)}</div></>}
    {numericFields(editor.version===1?PARAMETER_NAMES:editor.version>=3?['width','height']:NUMERIC_NAMES_V2.filter(name=>!advanced.includes(name)))}
    {editor.version!==1&&<details className="layout-advanced"><summary>{it?'Disposizione e identificazione avanzate':'Advanced layout and identification'}</summary>
      {numericFields(NUMERIC_NAMES_V2.filter(name=>advanced.includes(name)))}<div className="layout-policies">
      <label><input type="checkbox" checked={drafts.straightBoundary==='true'} disabled={editor.version<3&&(drafts.outline!=='rectangle'||!['hexagonal','triangular'].includes(drafts.layout??''))} onChange={event=>{editor.change('straightBoundary',String(event.target.checked));editor.commit();}}/> {it?'Bordo diritto':'Straight boundary'}</label>
      <p>{drafts.outline!=='rectangle'?(it?'Inattivo: questo contorno ritaglia sempre le celle.':'Inactive: this outline always clips every cell.'):!['hexagonal','triangular'].includes(drafts.layout??'')?(it?'Inattivo: questa disposizione ritaglia sempre le celle sul contorno.':'Inactive for this layout; cells always clip to the outline.'):(it?'Se disattivato, le celle intere possono superare le dimensioni nominali del pannello.':'Off keeps whole edge cells and can exceed the nominal panel dimensions.')}</p>
      <label><input type="checkbox" checked={drafts.orientationMark==='true'} disabled={editor.version<3&&Number(drafts.engravingDepth)===0} onChange={event=>{editor.change('orientationMark',String(event.target.checked));editor.commit();}}/> {it?'Indicatore di orientamento sul fondo':'Underside orientation mark'}</label>
      <p>{Number(drafts.engravingDepth)===0?(it?'Inattivo: profondit\u00e0 di incisione zero.':'Inactive: engraving depth is 0.'):(it?'La freccia incisa indica +Y. Se manca spazio per entrambe le incisioni, il numero appare solo sulla mappa.':'Recessed arrow points to assembly +Y. Parts that cannot fit both cuts retain a map-only ID.')}</p>
      <p>{it?'Limiti: 4000 pezzi, 120 secondi per generazione o esportazione e 2 GB di memoria. I modelli complessi possono superare i limiti di calcolo, mesh o memoria anche con meno pezzi.':'4,000-part hard ceiling; 120 seconds per generation or export; 2 GB memory budget. Complex designs can exceed work, mesh or memory limits. These limits do not promise throughput.'}</p>
    </div></details>}
    <h3>{it?'File ed esportazione':'Files and export'}</h3><div className="model-actions">
      <button type="button" onClick={editor.revert}>{it?'Ripristina il modello accettato':'Revert to accepted design'}</button>
      <label className="design-file-label" htmlFor="wall-art-file">{it?'Carica modello JSON':'Load design JSON'}<input id="wall-art-file" type="file" accept=".json,application/json" disabled={snapshot.status === 'failed'} onChange={event => { void editor.load(event.target.files?.[0]); event.target.value = ''; }} /></label>
    </div>
    {children}</details>
    <details className="design-export"><summary>{it?'Esporta':'Export'}</summary>
    <p>{it?'Millimetri. Pezzi separati nella posizione di montaggio, senza disposizione sul piano di stampa.':'Millimeters. Separate parts in assembly positions; no build-plate packing.'}</p>
    <div className="model-actions">
      {(['step', 'stl', '3mf'] as const).map(format => <button type="button" key={format} disabled={!editor.exportReady} onClick={() => editor.exportModel(format)}>{it?'Esporta':'Export'} {format.toUpperCase()}</button>)}
      {snapshot.exporting && <button type="button" onClick={editor.cancelExport}>{text(editor.locale,"Cancel export")}</button>}
    </div>
    {editor.downloadGroups&&<button type="button" onClick={editor.downloadGroups}>{text(editor.locale,"Download STL colour groups")}</button>}
    {editor.downloadHeld&&<><p>{it?'Il browser usa un file temporaneo. Al termine del download, libera il file prima di esportare ancora.':'The download uses a temporary browser file. After it finishes, release the file before another export.'}</p><button type="button" onClick={()=>void editor.releaseDownload()}>{text(editor.locale,"Release downloaded file")}</button></>}
    </details>
    {snapshot.status === 'failed' && <><button type="button" onClick={editor.retry}>{text(editor.locale,"Retry generation")}</button>
      <p>{it?'CAD non disponibile. Puoi salvare i parametri validi anche senza generare il modello.':'CAD is unavailable. You can save valid parameters without a generated model.'}</p>
      <button type="button" disabled={!editor.validDraft} onClick={() => editor.save(true)}>{text(editor.locale,"Save ungenerated parameters")}</button></>}
  </section>;
}

export function WallArtNotice({ editor, review }: { editor: WallArtEditor; review: (field?: string) => void }) {
  const { snapshot } = editor; const error = editor.inputError ?? snapshot.error;
  const layout=snapshot.accepted?.layout;
  const mapOnly=layout?.parts.filter(part=>part.identification.status==='map-only')??[];
  const overflow=layout&&layout.parameters.outline==='rectangle'&&!layout.parameters.straightBoundary&&
    (layout.result.bounds.min[0]<-layout.parameters.width/2-.001||layout.result.bounds.max[0]>layout.parameters.width/2+.001||
      layout.result.bounds.min[1]<-layout.parameters.height/2-.001||layout.result.bounds.max[1]>layout.parameters.height/2+.001);
  const status = snapshot.status === 'starting' ? 'Preparing the stepped-wave design…' : snapshot.status === 'recovering' ? 'Restoring the accepted CAD model…' : snapshot.status === 'generating' ? snapshot.accepted?'Generating model — previous valid design shown.':'Preparing the stepped-wave design…' : snapshot.status === 'failed' ? 'CAD unavailable.' : error?'Previous valid design shown.':snapshot.upgrade?'Upgrade preview — not accepted.':'Model ready.';
  const it=editor.locale==='it';
  const messages:Record<typeof status,string>={'Preparing the stepped-wave design…':'Preparazione del modello…','Restoring the accepted CAD model…':'Ripristino del modello CAD accettato…','Generating model — previous valid design shown.':'Generazione in corso. È visibile il modello valido precedente.','CAD unavailable.':'CAD non disponibile.','Previous valid design shown.':'È visibile il modello valido precedente.','Upgrade preview — not accepted.':'Anteprima aggiornamento da confermare.','Model ready.':'Modello pronto.'};
  return <section className={`notice${error ? ' field-error' : ''}`} aria-label={it?'Stato del modello':'Model status'}>
    <p role="status">{editor.live&&!editor.plan?(it?'Anteprima rapida · Il modello preciso serve per esportare.':'Live draft · Export unlocks when the precise model is ready.'):it?messages[status]:status}{snapshot.exporting ? it?` Preparazione ${snapshot.exporting.toUpperCase()}…`:` Preparing ${snapshot.exporting.toUpperCase()} from the captured design.` : ''}{editor.loadingFile ? it?' Lettura del file…':' Reading design file…' : ''}</p>
    {snapshot.progress&&<p aria-live="off">{it?`Avanzamento: ${snapshot.progress.completed} di ${snapshot.progress.total}`:`${snapshot.progress.stage}: ${snapshot.progress.completed} of ${snapshot.progress.total} items.`}</p>}
    {snapshot.accepted&&<p>{it?'Generatore accettato':'Accepted generator'} {snapshot.accepted.definition.generatorVersion}{'family' in snapshot.accepted.definition.parameters?` · ${snapshot.accepted.definition.parameters.family}`:''} · {snapshot.accepted.result.parts.length} {it?snapshot.accepted.result.parts.length===1?'elemento':'elementi':'parts'} · {snapshot.accepted.result.bounds.max.map((v,i)=>(v-snapshot.accepted!.result.bounds.min[i]!).toFixed(2).replace('.',it?',':'.')).join(' × ')} mm</p>}
    {overflow&&<p>{it?'Le celle intere superano il bordo nominale. Le dimensioni indicate sono quelle effettive del pannello.':'Whole-cell edge exceeds nominal size. The dimensions shown describe the actual assembly.'}</p>}
    {mapOnly.length>0&&!snapshot.upgrade&&<><p>{it?`Solo sulla mappa · Elementi senza numero o freccia sul fondo: ${mapOnly.length}. Consulta la mappa numerata per i motivi.`:`Map-only ID · ${mapOnly.length} valid parts have no underside number or arrow. The numbered plan explains each reason.`}</p><button type="button" onClick={editor.reviewMapOnly}>{text(editor.locale,"Review map-only parts")}</button></>}
    {snapshot.upgrade&&<><p>{it?`Resta attivo il progetto originale del generatore ${snapshot.accepted?.definition.generatorVersion}. Anteprima:`:`The original generator-${snapshot.accepted?.definition.generatorVersion} design is still accepted. Candidate:`} {snapshot.upgrade.result.parts.length} {it?'parti':'parts'} · {snapshot.upgrade.result.bounds.max.map((v,i)=>(v-snapshot.upgrade!.result.bounds.min[i]!).toFixed(2)).join(' × ')} mm. {snapshot.upgrade.correspondence.length} {it?'identità di parte corrispondenti.':'part identities matched.'}</p><button type="button" onClick={editor.confirmUpgrade}>{text(editor.locale,"Confirm upgrade")}</button><button type="button" onClick={editor.revert}>{text(editor.locale,"Cancel upgrade")}</button></>}
    {snapshot.accepted?.layout&&snapshot.accepted.layout.excluded.length>0&&<><p>{snapshot.accepted.layout.excluded.length} small fragments excluded. Review their locations in the numbered plan.</p>{snapshot.acknowledgedKey!==snapshot.accepted.layout.exclusionKey&&<button type="button" onClick={editor.acknowledge}>{text(editor.locale,"Acknowledge excluded fragments")}</button>}</>}
    {error && <><p id="wall-art-error">{error.message===decimalError?(it?decimalError:'Enter a number without thousands separators, for example 12.5.'):it?italianFailure(error.message)??<>Verifica le impostazioni. Dettagli in inglese: <span lang="en">{error.message}</span></>:error.message}</p><button type="button" onClick={() => review(error.field)}>{it?'Verifica le impostazioni del modello':'Review model settings'}</button></>}
    {!error && editor.dirty && snapshot.status === 'ready' && <p>{it?'Modifiche non confermate. Inserisci un valore valido o annulla per esportare.':'Uncommitted changes. Enter a valid value or revert to enable export.'}</p>}
    {['starting', 'generating'].includes(snapshot.status) && <button type="button" onClick={editor.revert}>{text(editor.locale,"Cancel generation")}</button>}
    {snapshot.status === 'failed' && <button type="button" onClick={editor.retry}>{text(editor.locale,"Retry CAD engine")}</button>}
  </section>;
}
