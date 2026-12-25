/** Keep partially typed decimals separate from the numbers staged for validation. */
import {useState} from 'react';
import {decimal,decimalError} from './definition-drafts.ts';

type Props={locale:'en'|'it';value:number;change:(n:number)=>void;commit?:()=>void;disabled?:boolean;min?:number|undefined;max?:number|undefined;step?:number|'any'|undefined};
export function DecimalField({locale,value,change,commit,...limits}:Props){
  const [draft,setDraft]=useState<{raw:string;n:number}>();
  const raw=Object.is(draft?.n,value)?draft?.raw:undefined;
  const invalid=!Number.isFinite(value);
  const display=invalid?'':String(value).replace('.',locale==='it'?',':'.');
  return <><input {...limits} type={locale==='it'||raw?.includes(',')?'text':'number'} inputMode="decimal"
    aria-invalid={invalid} value={raw??display} onBlur={commit} onChange={event=>{
      const raw=event.target.value,n=Number(decimal(raw,locale)||NaN);
      setDraft({raw,n});change(n);
    }}/>
    {invalid&&<span role="alert">{locale==='it'?decimalError:'Enter a number without grouping, for example 12.5.'}</span>}</>;
}
