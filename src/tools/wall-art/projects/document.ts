/** Portable project v1. Keep UTF-8 design text verbatim, including any BOM. */
import {parseSavedDesign,serializeVersionedDesign} from '../model/design-file.ts';
import {exactObject} from '../model/validation.ts';
import type {SavedDefinition} from '../model/definition.ts';

export const MiB=1024*1024;
export const encode=(s:string)=>new TextEncoder().encode(s);
export const decode=(b:Uint8Array)=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
export const source=(d:SavedDefinition)=>decode(serializeVersionedDesign(d));
export const uid=()=>crypto.randomUUID();
export const now=()=>new Date().toISOString();
export type Credit={id:string;author:string;rights:'owner-cleared';title:string};
export type Project={format:'wall-art-project';version:1;projectId:string;title:string;createdAt:string;updatedAt:string;
  design:string;baseline:string;name:string;preset:string|null;printer:{width:number;depth:number;density:number};
  credit:Credit|null;imported:{createdAt:string;updatedAt:string}|null};
export function fresh(design:string,title='Untitled wall art'):Project{
  const date=now();return {format:'wall-art-project',version:1,projectId:uid(),title,createdAt:date,updatedAt:date,
    design,baseline:design,name:'Original',preset:null,printer:{width:256,depth:256,density:1.24},credit:null,imported:null};
}
export function check(ok:unknown,message='Invalid or unsupported project.'):asserts ok{if(!ok)throw Error(message);}
function id(s:unknown){check(typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s));}
export function title(s:unknown,max=120){
  check(typeof s==='string'&&s.trim()&&[...s.trim()].length<=max&&!/[\p{Cc}\p{Cs}]/u.test(s),`Use 1–${max} plain text characters.`);return s.trim();
}
function dates(p:{createdAt:string;updatedAt:string}){
  for(const d of [p.createdAt,p.updatedAt])check(typeof d==='string'&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString()===d);
}
function credit(c:Credit){exactObject(c,['id','title','author','rights']);id(c.id);title(c.title);title(c.author,80);check(c.rights==='owner-cleared');}
export function designOf(text:string){check(typeof text==='string'&&decode(encode(text))===text);return parseSavedDesign(encode(text));}
export function project(input:unknown):Project{
  const p=exactObject(input,['format','version','projectId','title','createdAt','updatedAt','design','baseline','name','preset','printer','credit','imported']) as Project;
  check(p.format==='wall-art-project'&&p.version===1,'Unsupported project format or version.');
  id(p.projectId);dates(p);title(p.name);if(p.preset!==null)id(p.preset);
  if(p.imported!==null){exactObject(p.imported,['createdAt','updatedAt']);dates(p.imported);}
  if(p.credit!==null)credit(p.credit);
  exactObject(p.printer,['width','depth','density']);const {width,depth,density}=p.printer;
  check([width,depth,density].every(Number.isFinite)&&width>=1&&depth>=1&&density>=.5&&density<=3);
  check(designOf(p.design).modelSchemaVersion===designOf(p.baseline).modelSchemaVersion,'Incompatible reset baseline.');
  check(encode(JSON.stringify(p)).length<=16*MiB);return {...p,title:title(p.title)};
}
export function parse(bytes:Uint8Array,limit:number):unknown{
  check(bytes.length<=limit,'File exceeds the size limit.');
  let value:unknown;try{value=JSON.parse(decode(bytes));}catch{throw Error('Expected complete UTF-8 JSON.');}
  function visit(v:unknown,n:number){check(n<=16);if(v&&typeof v==='object')for(const child of Object.values(v))visit(child,n+1);}
  visit(value,0);return value;
}
export function content(p:Project){
  return JSON.stringify([p.title,p.name,p.preset,p.credit,p.printer,designOf(p.design),designOf(p.baseline)],(_,v)=>
    v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
export function copy(p:Project,suffix=' copy'):Project{
  return {...p,projectId:uid(),title:[...p.title].slice(0,120-suffix.length).join('')+suffix,createdAt:now(),updatedAt:now()};
}
export function matches(text:string,query:string){
  const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const value=normalize(text);return normalize(query).split(/\s+/).every(word=>value.includes(word));
}
export function batch(bytes:Uint8Array){
  const b=exactObject(parse(bytes,128*MiB),['format','version','projects']);
  check(b.format==='wall-art-backup'&&b.version===1&&Array.isArray(b.projects)&&b.projects.length>=1&&b.projects.length<=20);
  const projects=b.projects.map(project);check(new Set(projects.map(p=>p.projectId)).size===projects.length,'Duplicate project IDs.');
  return projects;
}
export function share(design:string){
  const bytes=encode(JSON.stringify({format:'wall-art-share',version:1,design}));
  check(bytes.length<=24576,'Link too large. Save a project file.');
  const hash='#design?share=v1.'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  check(hash.length<=32768,'Link too large. Save a project file.');return hash;
}
export function shared(hash:string){
  check(hash.length<=32768&&/^#design\?share=v1\.[\w-]+$/.test(hash));
  const b=atob(hash.split('.')[1]!.replaceAll('-','+').replaceAll('_','/'));
  const v=exactObject(parse(Uint8Array.from(b,c=>c.charCodeAt(0)),16*MiB),['format','version','design']);
  check(v.format==='wall-art-share'&&v.version===1&&typeof v.design==='string'&&share(v.design)===hash);
  return project(fresh(v.design));
}
export function gallery(bytes:Uint8Array){
  const cards=parse(bytes,32*MiB);check(Array.isArray(cards)&&cards.length<=100);
  const seen=new Set<string>();return cards.flatMap(card=>{
    try{exactObject(card,['id','title','author','rights','design']);const {design,...c}=card;credit(c);check(!seen.has(c.id));
      const p=project({...fresh(design,c.title),credit:c});seen.add(c.id);return [p];
    }catch{return [];}
  });
}
