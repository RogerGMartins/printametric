import {text} from './messages.ts';
import {DecimalField} from './DecimalField.tsx';
/** Preview normalized data only. Submit both references and their settings together. */
import {useEffect,useRef,useState} from 'react';
import {assetId,imageSampler} from '../assets/image.ts';
import {cropRect,defaultImage} from '../assets/settings.ts';
import {normalize,type Source} from '../assets/normalize.ts';
import {outline} from '../assets/outline.ts';
import type {AssetDesign} from '../model/definition.ts';
import type {WallArtEditor} from './useWallArt.ts';

export function AssetControls({design,editor}:{design:AssetDesign;editor:WallArtEditor}){
  const [draft,set]=useState(design),[error,fail]=useState(''),[busy,reading]=useState(false);
  const job=useRef<AbortController|null>(null),canvas=useRef<HTMLCanvasElement>(null);
  const {image,assets,outlineFit,parameters:{width,height}}=draft;
  const photo=assets[draft.imageAssetId??''],shape=assets[draft.outlineAssetId??''];
  useEffect(()=>()=>job.current?.abort(),[]);
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx||photo?.kind!=='image')return;
    if(!Object.values(image.crop).every(Number.isFinite)||image.cropScale<1)return;
    const sample=imageSampler(photo,image,width,height),pixels=ctx.createImageData(160,160);
    for(let i=0;i<160*160;i++){
      const p=sample(((i%160+.5)/160-.5)*width,(.5-(Math.floor(i/160)+.5)/160)*height);
      const rgb=(v:number)=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055);
      const z=p.height*255;
      pixels.data.set(image.relief&&!image.colour?[z,z,z,255]:[rgb(p.r/p.alpha),rgb(p.g/p.alpha),rgb(p.b/p.alpha),255*p.alpha],4*i);
    }
    ctx.putImageData(pixels,0,0);
  },[photo,image,width,height]);
  function replace(kind:Source['kind'],item?:typeof assets[string],fit=outlineFit){
    const key=kind==='image'?'imageAssetId':'outlineAssetId',next={...assets};
    delete next[draft[key]??''];
    const id=item?assetId(item):null;
    if(id&&item)next[id]=item;
    set({...draft,assets:next,[key]:id,outlineFit:fit,image:kind==='image'&&!item?defaultImage:image});fail('');
  }
  async function read(kind:Source['kind'],file:File){
    const controller=new AbortController();job.current=controller;reading(true);fail('');
    try{const item=await normalize({kind,file,width,height,fit:outlineFit},controller.signal);
      if(!controller.signal.aborted)replace(kind,item);
    }catch(e){if(!controller.signal.aborted)fail(String(e));}
    finally{if(job.current===controller){reading(false);job.current=null;}}
  }
  function change(patch:Partial<typeof image>){
    const v={...image,...patch};set({...draft,image:{...v,crop:cropRect(v.cropX,v.cropY,v.cropScale)}});
  }
  const it=editor.locale==='it';
  const preview={width:'100%',maxHeight:180,aspectRatio:`${width}/${height}`,objectFit:'fill' as const};
  return <div className="asset-controls">
    <p role="status">{it?(busy?'Verifica del file…':draft!==design?'Solo anteprima. Accetta per rigenerare.':photo||shape?'File accettati.':'Scegli un file locale. Nessun file viene inviato.'):busy?'Reading and checking file…':draft!==design?'Preview only. Accept to regenerate.':photo||shape?'Assets accepted.':'Choose a local file. Nothing is uploaded.'}</p>
    <fieldset disabled={busy||!editor.ready}>
      {(['outline','image'] as const).map(kind=><label key={kind}>{kind==='image'?'PNG or JPEG · 8 MiB':'SVG outline · 2 MiB'}
        <input type="file" accept={kind==='image'?'image/jpeg,image/png':'.svg'} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void read(kind,file);}}/></label>)}
      {shape?.kind==='outline'&&<>
        <svg role="img" aria-label={text(editor.locale,"Outline preview")} viewBox="0 0 1 1" preserveAspectRatio="none" style={{...preview,aspectRatio:outlineFit==='contain'?shape.aspect:width/height}}>
          <path fill="currentColor" fillRule="evenodd" d={shape.rings.map(r=>'M'+r.points.map(([x,y])=>`${x} ${1-y}`).join('L')+'Z').join('')}/>
        </svg>
        <label>{text(editor.locale,"Outline fit")}<select value={outlineFit} onChange={e=>{const fit=e.target.value as typeof outlineFit;
          try{replace('outline',outline(shape.shapes,width,height,fit),fit);}catch(e){fail(String(e));}}}><option value="contain">{text(editor.locale,"Contain")}</option><option value="stretch">{text(editor.locale,"Stretch")}</option></select></label>
        <button type="button" onClick={()=>replace('outline')}>{text(editor.locale,"Remove SVG and use panel outline")}</button>
      </>}
      {photo&&<>
        <canvas ref={canvas} width={160} height={160} style={preview} role="img" aria-label={text(editor.locale,"Image crop preview")}/>
        <p>{text(editor.locale,"Actual crop:")} {Object.values(image.crop).map(n=>(100*n).toFixed(1)+'%').join(' · ')} {editor.locale==='it'?'(sinistra, alto, larghezza, altezza)':'(left, top, width, height)'}</p>
        <label>{text(editor.locale,"Image fit")}<select value={image.fit} onChange={e=>change({fit:e.target.value as typeof image.fit})}>{['contain','cover','stretch'].map((s,i)=><option key={s} value={s}>{it?['Adatta','Riempi','Estendi'][i]:s}</option>)}</select></label>
        {(['cropX','cropY','cropScale'] as const).map(k=><label key={k}>{text(editor.locale,"Crop")} {it&&k==='cropScale'?'scala':k.slice(4)}<DecimalField locale={editor.locale} min={k==='cropScale'?1:0} max={k==='cropScale'?8:1} step={k==='cropScale'?.05:.01} value={image[k]} change={n=>change({[k]:n})}/></label>)}
        <label>{text(editor.locale,"Image rotation")}<select value={image.imageRotation} onChange={e=>change({imageRotation:Number(e.target.value) as typeof image.imageRotation})}>{[0,90,180,270].map(n=><option key={n} value={n}>{n}°</option>)}</select></label>
        {(['flipX','flipY','invertRelief','relief','colour'] as const).map((k,i)=><label key={k}><input type="checkbox" checked={image[k]} onChange={()=>change({[k]:!image[k]})}/>{(it?['Rifletti in orizzontale','Rifletti in verticale','Inverti rilievo','Rilievo da immagine','Colori da immagine']:['Flip horizontally','Flip vertically','Invert relief','Image relief','Image colours'])[i]}</label>)}
        <button type="button" onClick={()=>replace('image')}>{text(editor.locale,"Remove image and use surface and palette")}</button>
      </>}
      <button type="button" disabled={draft===design} onClick={()=>{try{editor.applyFrame({...draft,palette:design.palette});}catch(e){fail(String(e));}}}>{text(editor.locale,"Accept assets")}</button>
    </fieldset>
    {error&&<p role="alert">{it?'Verifica il file e le impostazioni. Dettagli in inglese: ':null}<span lang="en">{error}</span></p>}
    <button type="button" onClick={()=>{job.current?.abort();set(design);fail('');}}>{text(editor.locale,"Cancel import")}</button>
  </div>;
}
