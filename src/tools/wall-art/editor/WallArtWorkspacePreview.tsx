import {text} from './messages.ts';
/** Switching preview mode does not regenerate geometry or remount the 3D camera. */
import type { WallArtEditor } from './useWallArt.ts';
import { WallArtPreview } from './WallArtPreview.tsx';
import { WallArtPlan } from './WallArtPlan.tsx';
export function WallArtWorkspacePreview({editor}:{editor:WallArtEditor}) {
  const {plan,setPlan}=editor,layout=editor.snapshot.upgrade??editor.snapshot.accepted?.layout;
  const artwork=editor.snapshot.upgrade?.result??editor.snapshot.accepted?.result??null;
  const {mode,colour}=editor.frameView;
  const result=artwork&&layout?.frame&&mode!=='Artwork'?{...artwork,parts:[...(mode==='Frame only'?[]:artwork.parts),
    ...layout.frame.parts.map(({part})=>({...part,material:{slot:1,label:'Frame',colour}}))]}:artwork;
  return <>
    {layout&&<div className="preview-mode" role="group" aria-label={text(editor.locale,"Model preview mode")}><button type="button" aria-pressed={!plan} onClick={()=>setPlan(false)}>3D</button><button type="button" aria-pressed={plan} onClick={()=>setPlan(true)}>{text(editor.locale,"Numbered plan")}</button></div>}
    <div className="preview-layer" hidden={Boolean(plan&&layout)}><WallArtPreview locale={editor.locale} result={result}/></div>
    {plan&&layout&&<WallArtPlan editor={editor} layout={layout} number={editor.selectedPart} setNumber={editor.setSelectedPart}/>}
  </>;
}
