/** Internal payloads only. Reopen the generated ZIP before exposing it for download. */
import {zipSync,unzipSync} from 'fflate';
import type {ExportFormat} from '../../../shared/geometry/types.ts';
import {assumptions,type Rows} from './assembly.ts';
import type {Printer} from './packing.ts';
import {documentPDF,type Paper} from './document.ts';

export type Options={locale?:'en'|'it';models:boolean;documents:boolean;editable:boolean;frame:boolean;format:ExportFormat;paper:Paper};
export type Job={options:Options;rows:Rows;printer:Printer;source:string;generator:number;revision:number;
  density:number;warnings:string[];excluded:unknown[];hasFrame:boolean;output:'zip'|'map'|'sheet'};
export const limit=256*1024**2;
// Reserve 128 MiB for writer overhead plus six payload copies during ZIP verification.
export function checkWorkingSet(bytes:number){
  if(bytes*6+128*1024**2>768*1024**2)throw Error('Kit exceeds packaging memory. Prepare fewer outputs together.');
}
const encode=(text:string)=>new TextEncoder().encode(text);
async function digest(bytes:Uint8Array){
  const hash=await crypto.subtle.digest('SHA-256',bytes.slice());
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
export function validateSelection(o:Options){
  if(o.frame)throw Error('Frame is for CAD evaluation only. Deselect frame for decorative-only output.');
  if(!o.models&&!o.documents)throw Error('Select models or documents.');
  if(!['step','3mf','stl'].includes(o.format))throw Error('Choose a model format.');
}
export async function packageKit(job:Job,models:Uint8Array[],packaging=()=>{}){
  const {source,rows,options:o,output,...metadata}=job;
  if(output!=='zip')return documentPDF(rows,o.paper,output,job.density,job.warnings,o.locale);
  validateSelection(o);
  const entries:Record<string,Uint8Array>={};
  const groups=new Map(rows.map(r=>[r.plate,r.group]));
  if(!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length||groups.size>200||models.length!==(o.models?groups.size:0)||
    rows.some(r=>!r.id||!Number.isInteger(r.plate)||r.plate<1||r.plate>groups.size||groups.get(r.plate)!==r.group))throw Error('Invalid kit references.');
  const paths=models.map((bytes,i)=>{
    const group=groups.get(i+1);
    if(!Number.isSafeInteger(group)||!bytes.length)throw Error('Missing plate.');
    const path=`models/colour-${group}/plate-${String(i+1).padStart(3,'0')}.${o.format}`;
    entries[path]=bytes;return path;
  });
  if(o.editable)entries['project.json']=encode(source);
  if(o.documents)entries['documents/assembly.pdf']=await documentPDF(rows,o.paper,'both',job.density,job.warnings,o.locale);
  packaging();
  checkWorkingSet(Object.values(entries).reduce((n,b)=>n+b.length,0));
  const files=[];
  let expanded=0;
  for(const [path,bytes] of Object.entries(entries)){
    expanded+=bytes.length;
    if(expanded>limit*2)throw Error('Expanded kit exceeds 512 MiB.');
    files.push({path,bytes:bytes.length,sha256:await digest(bytes)});
  }
  const manifest={version:1,units:'mm',packer:1,...metadata,locale:o.locale??'en',options:o,assumptions,
    frameQualification:job.hasFrame?'evaluation only; omitted':'none',snapshot:await digest(encode(JSON.stringify(job))),
    parts:rows.map(({paths:_,...r})=>({...r,file:paths[r.plate-1]})),files};
  entries['manifest.json']=encode(JSON.stringify(manifest));
  // Stored entries make the peak allocation predictable. Reject before allocating the ZIP.
  if(files.length+1>10000||expanded+entries['manifest.json'].length>limit)throw Error('Kit exceeds ZIP limits.');
  checkWorkingSet(expanded+entries['manifest.json'].length);
  const zip=zipSync(entries,{level:0});
  if(zip.length>limit)throw Error('ZIP exceeds 256 MiB.');
  await verifyKit(zip,manifest);
  return zip;
}

export async function verifyKit(zip:Uint8Array,manifest:{files:{path:string;bytes:number;sha256:string}[]}){
  const {files}=manifest,check=unzipSync(zip);
  if(Object.keys(check).length!==files.length+1)throw Error('Invalid file count.');
  if(new TextDecoder().decode(check['manifest.json'])!==JSON.stringify(manifest))throw Error('Invalid manifest.');
  for(const f of files)if(check[f.path]?.length!==f.bytes||await digest(check[f.path]!)!==f.sha256)throw Error(`Invalid payload: ${f.path}`);
}
