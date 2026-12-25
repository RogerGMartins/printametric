/** Version-tagged text drafts preserve invalid entries without changing accepted CAD. */
import { PARAMETER_NAMES } from '../model/parameters.ts';
import { NUMERIC_NAMES_V2,PARAMETER_NAMES_V2 } from '../model/parameters-v2.ts';
import { NUMERIC_NAMES_V3,PARAMETER_NAMES_V3,BOOLEAN_NAMES_V3 } from '../model/parameters-v3.ts';
import { validateDesignDefinition,type DesignDefinition } from '../model/definition.ts';
import { DesignError } from '../model/budget.ts';
import { DEFAULT_MOVEMENT, resizeMovement, type Influence } from '../model/parameters-v4.ts';
export type DefinitionDrafts=Record<string,string>;
export const decimalError='Inserisci un numero senza separatori delle migliaia, ad esempio 12,5.';
// Keep typed text separate from canonical values used by sliders and CAD.
export function decimal(text:string,locale:'en'|'it'){
  const value=text.trim();
  if(locale==='it'&&(value.includes('.')||/^[+-]?[1-9]\d{0,2},\d{3}$/.test(value)))return '';
  const digits=locale==='it'?value.replace(',','.'):value;
  return /^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(digits)&&Number.isFinite(Number(digits))?digits:'';
}
/** Decimal shifting avoids a multiply/divide rounding change when an untouched
 * imported ratio is displayed as a percentage and submitted again. */
function shiftDecimal(text:string,places:number):string {
  const match=/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text.trim());
  if(!match||!(match[2]||match[3])||!Number.isFinite(Number(text)))return text;
  const digits=(match[2]??'')+(match[3]??''),point=(match[2]?.length??0)+Number(match[4]??0)+places;
  if(Math.abs(point)>400)return String(Number(text)*10**places);
  return (match[1]+(point<=0?'0.'+'0'.repeat(-point)+digits:point>=digits.length?digits+'0'.repeat(point-digits.length):digits.slice(0,point)+'.'+digits.slice(point))).replace(/^([+-]?)0+(?=\d)/,'$1');
}
export function definitionDrafts(definition:DesignDefinition):DefinitionDrafts {
  return Object.fromEntries(Object.entries(definition.parameters).map(([key,value])=>[key,
    key==='points'?JSON.stringify(value):definition.generatorVersion>=3&&['topRatio','stepBlend'].includes(key)?shiftDecimal(String(value),2):String(value)]));
}
export function parseDefinitionDrafts(drafts:DefinitionDrafts,version:1|2|3|4):DesignDefinition {
  for(const key of Object.keys(drafts))if(key.startsWith('raw:')&&!drafts[key.slice(4)]){
    throw new DesignError('PARAMETER',decimalError,key.slice(4));
  }
  const parameters:Record<string,unknown>={};
  for(const name of version===1?PARAMETER_NAMES:version===2?PARAMETER_NAMES_V2:PARAMETER_NAMES_V3){
    const text=drafts[name]??'';
    if(((version>=3?NUMERIC_NAMES_V3:NUMERIC_NAMES_V2) as readonly string[]).includes(name)){
      if(!text.trim())throw new DesignError('REQUIRED','Enter a number.',name);
      const percentage=version>=3&&['topRatio','stepBlend'].includes(name);
      if(percentage&&(!Number.isFinite(Number(text))||Number(text)<(name==='topRatio'?10:0)||Number(text)>100))
        throw new DesignError('PARAMETER',`${name==='topRatio'?'Top size':'Top blend'} must be ${name==='topRatio'?'10':'0'}–100%.`,name);
      parameters[name]=Number(percentage?shiftDecimal(text,-2):text);
    }else if((BOOLEAN_NAMES_V3 as readonly string[]).includes(name)){
      if(text!=='true'&&text!=='false')throw new DesignError('PARAMETER','Choose true or false.',name);
      parameters[name]=text==='true';
    }else parameters[name]=text;
  }
  if(version===4){
    for(const [key,value] of Object.entries(DEFAULT_MOVEMENT)){
      const text=drafts[key]??'';
      if(!text.trim())throw new DesignError('REQUIRED','Enter a value.',key);
      parameters[key]=key==='points'?JSON.parse(text):typeof value==='boolean'?JSON.parse(text):Number(text);
    }
    const points=parameters.points as Influence[];
    for(const [i,q] of points.entries())for(const key of Object.keys(q) as (keyof Influence)[]){
      const text=drafts[`point.${i}.${key}`];
      if(text!==undefined)Object.assign(q,{[key]:key==='type'?text:text.trim()?Number(text):NaN});
    }
    if(drafts.panelWidth!==undefined){
      const original=validateDesignDefinition({modelSchemaVersion:4,generatorVersion:4,parameters:{...parameters,width:Number(drafts.panelWidth),height:Number(drafts.panelHeight)}});
      if(original.generatorVersion===4)return {...original,parameters:resizeMovement(original.parameters,{width:Number(parameters.width),height:Number(parameters.height)})};
    }
  }
  return validateDesignDefinition({modelSchemaVersion:version,generatorVersion:version,parameters});
}
