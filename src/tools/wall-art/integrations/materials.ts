/** Original approximate colours. Only trusted catalogue records may supply slicer keys. */
import {exactObject} from '../model/validation.ts';
import type {Palette} from '../model/colour.ts';

export type Binding={catalogueVersion:string;materialId:string;label:string;hex:string;density:number|null};
export type Bindings={bands:(Binding|null)[];frame:Binding|null};
export function emptyBindings():Bindings{return {bands:Array(8).fill(null),frame:null};}
const sourceRecord={author:'Printametric',verified:'2026-12-24',license:'LICENSE'};
function family(family:'standard-pla'|'matte-pla',entries:string[]){
  return entries.map((row,i)=>{
    const [hex,name]=row.split(':');
    return {family,sourceRecord,catalogueVersion:'1',materialId:`${family}-${i+1}`,displayName:name!,previewColour:'#'+hex,density:null,slicerMaterialKey:null};
  });
}
export const materials=[
  ...family('standard-pla',[
    'F8F8F5:Chalk','E6E1D3:Porcelain','BCC4CD:Silver mist','666C77:Steel','23252B:Carbon',
    '912237:Currant','D93939:Poppy','FA7869:Coral','F36821:Ember','FFAB30:Marigold',
    'FFE04A:Lemon','CCD949:Citron','72B644:Leaf','17784C:Fern','124B3C:Pine',
    '30BFAD:Lagoon','037F8A:Teal','50C4EB:Ice blue','3875CD:Ocean','233E88:Ink',
    '433576:Indigo','8149AD:Iris','CC90D4:Lilac','CC4076:Berry','FFACC0:Blush',
    'FFD6AC:Peach','C99457:Honey','915636:Chestnut','542D27:Cocoa','827061:Umber']),
  ...family('matte-pla',[
    'FAF6ED:Plaster','E4D8BF:Flax','C3B69E:Stone','898985:Pebble','33373B:Slate',
    '91463F:Brick','CD7558:Clay','EAA278:Apricot','D19F45:Ochre','E1CE82:Straw',
    'A5AC74:Olive','93AE92:Sage','536E4D:Moss','33685D:Spruce','74AFA6:Sea glass',
    'A6C5D2:Cloud','628BA1:Harbour','465478:Denim','343B56:Midnight','74678F:Heather',
    'BCA6C7:Wisteria','AB7386:Mauve','E1A6A4:Rose','AD8669:Sand','67534C:Bark'])];
export function binding(m:typeof materials[number]):Binding{
  return {catalogueVersion:m.catalogueVersion,materialId:m.materialId,label:m.displayName,hex:m.previewColour,density:m.density};
}
export function validateBindings(value:unknown,p:Palette):Bindings{
  const {bands,frame}=exactObject(value,['bands','frame']);
  function invalid():never{throw Error('Check material version, ID and saved colour.');}
  function read(raw:unknown,colour:string,name?:string){
    if(raw===null)return null;
    const {catalogueVersion,materialId,label,hex,density}=exactObject(raw,['catalogueVersion','materialId','label','hex','density']) as Binding;
    if([catalogueVersion,materialId].some(s=>typeof s!=='string'||!/^[!-~]{1,64}$/.test(s))||hex!==colour||
      typeof label!=='string'||!label.trim()||label!==label.trim()||Array.from(label).length>80||/[<>\p{Cc}\p{Cs}]/u.test(label)||
      (name!==undefined&&label!==name)||(density!==null&&(!Number.isFinite(density)||density<.5||density>3)))invalid();
    const result={catalogueVersion,materialId,label,hex,density};
    if(catalogueVersion==='1'){
      const m=materials.find(x=>x.materialId===materialId);
      if(!m||JSON.stringify(binding(m))!==JSON.stringify(result))invalid();
    }
    return result;
  }
  if(!Array.isArray(bands)||bands.length!==8||Reflect.ownKeys(bands).length!==9)invalid();
  return {bands:p.colours.map((c,i)=>read(Object.getOwnPropertyDescriptor(bands,i)?.value,c,p.labels[i])),frame:read(frame,p.frameColour)};
}
