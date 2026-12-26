/** Sparse overrides by generator lattice/component ID. Height is relief in mm. */
import {DesignError} from './budget.ts';
import {validateParametersV4,type ParametersV4} from './parameters-v4.ts';
import {exactObject} from './validation.ts';

export type BlockEdit=Partial<Pick<ParametersV4,'family'|'topRatio'|'concavity'>> & {height?:number;colour?:string};
export type Blocks=Record<string,BlockEdit>;

export function blockParameters(p:ParametersV4,edit?:BlockEdit){
  if(!edit)return p;
  const {height,colour:_,...shape}=edit;
  return validateParametersV4({...p,...shape,...(height===undefined?{}:{minimumRelief:height,depth:0})});
}

export function validateBlocks(value:unknown,p:ParametersV4):Blocks{
  const fail=():never=>{throw new DesignError('PARAMETER','Check block IDs, colours and shape settings.');};
  if(!value||typeof value!=='object'||Array.isArray(value))return fail();
  const keys=Object.keys(value).sort();
  if(keys.length>400)return fail();
  const raw=exactObject(value,keys),blocks:Blocks={};
  for(const id of keys){
    const item=raw[id];
    if(!/^wa-g4-(?:s|t|h|v|d):[\w,.-]{1,80}:c\d{1,4}:i\d{1,4}$/.test(id)||!item||typeof item!=='object')return fail();
    const fields=Object.keys(item).sort();
    if(!fields.length||fields.some(k=>!['height','topRatio','concavity','family','colour'].includes(k)))return fail();
    const edit=exactObject(item,fields) as BlockEdit;
    if(fields.some(k=>Object.getOwnPropertyDescriptor(edit,k)?.value===undefined)||
      (edit.colour!==undefined&&(typeof edit.colour!=='string'||!/^#[A-F0-9]{6}$/.test(edit.colour))))return fail();
    blockParameters(p,edit);
    blocks[id]=edit;
  }
  return blocks;
}
