import {text} from './messages.ts';
/** Switching preview mode does not regenerate geometry or remount the 3D camera. */
import type { WallArtEditor } from './useWallArt.ts';
import { WallArtPreview } from './WallArtPreview.tsx';
import { WallArtPlan } from './WallArtPlan.tsx';
export function WallArtWorkspacePreview({editor}:{editor:WallArtEditor}) {
  const {plan,setPlan}=editor,layout=editor.snapshot.upgrade??editor.snapshot.accepted?.layout;
  const artwork=editor.live??editor.snapshot.upgrade?.result??editor.snapshot.accepted?.result??null;
  const {mode,colour}=editor.frameView;
  const q=editor.points[0],p=editor.validDraft?.generatorVersion===4?editor.validDraft.parameters:null;
  const centre=q&&p&&!editor.blockId&&q.type!=='flow'?{x:q.x,y:q.y,commit:editor.commit,move:(x:number,y:number)=>{
    const clamp=(n:number,size:number)=>Math.max(-size/2,Math.min(size/2,n));
    editor.change('points',JSON.stringify([{...q,x:clamp(x,p.width),y:clamp(y,p.height)},...editor.points.slice(1)]));
  }}:undefined;
  const result=artwork&&layout?.frame&&mode!=='Artwork'?{...artwork,parts:[...(mode==='Frame only'?[]:artwork.parts),
    ...layout.frame.parts.map(({part})=>({...part,material:{slot:1,label:'Frame',colour}}))]}:artwork;
  return <>
    {layout&&<div className="preview-mode" role="group" aria-label={text(editor.locale,"Model preview mode")}><button type="button" aria-pressed={!plan} onClick={()=>setPlan(false)}>3D</button><button type="button" aria-pressed={plan} onClick={()=>setPlan(true)}>{text(editor.locale,"Numbered plan")}</button></div>}
    <div className="preview-layer" hidden={Boolean(plan&&layout)}><WallArtPreview locale={editor.locale} result={result} selection={editor.cells?{id:editor.blockId,pick:editor.pickBlock,centre}:undefined}/></div>
    {plan&&layout&&<WallArtPlan editor={editor} layout={layout} number={editor.selectedPart} setNumber={editor.setSelectedPart}/>}
  </>;
}
