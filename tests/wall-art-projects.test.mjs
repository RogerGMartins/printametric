import test from 'node:test';
import assert from 'node:assert/strict';
import {batch,content,copy,designOf,encode,fresh,gallery,matches,MiB,parse,project,share,shared,source,title} from '../src/tools/wall-art/projects/document.ts';
import {changes,Conflict} from '../src/tools/wall-art/projects/store.ts';
import {catalogue} from '../src/tools/wall-art/model/catalogue.ts';
import {advance,empty} from '../src/tools/wall-art/projects/history.ts';
test('AC-5 history evicts oldest, stages without mutation and branches',()=>{
  let h=empty();for(let i=0;i<=100;i++)h=advance(h,{...p,title:String(i)},'edit');
  assert.equal(h.past.length,100);assert.equal(h.past[0].title,'1');assert.ok(h.evicted);
  const undo=advance(h,p,'undo');assert.equal(h.future.length,0);
  assert.equal(advance(undo,h.past.at(-1),'redo').past.at(-1).title,'100');
  assert.equal(advance(undo,p,'edit').future.length,0);
});
const design=source(catalogue[0].definition),p=fresh(design);
const bytes=v=>encode(JSON.stringify(v));
test('AC-1/2/6 project preserves exact source, validates both designs and normalizes search',()=>{
  const raw='\ufeff '+design;
  assert.equal(project(parse(bytes({...p,design:raw}),16*MiB)).design,raw);
  assert.equal(content(p),content({...p,design:raw}));
  assert.notEqual(content(p),content({...p,printer:{...p.printer,width:2}}));
  assert.equal(title('🌲'.repeat(120)).length,240);
  for(const bad of ['','a\n','🌲'.repeat(121),null])assert.throws(()=>title(bad));
  for(const bad of [{version:2},{baseline:'{}'},{assets:[]},{printer:{}},{design:JSON.stringify({...JSON.parse(design),seed:-1})}])assert.throws(()=>project({...p,...bad}));
  assert.throws(()=>parse(new Uint8Array(16*MiB+1),16*MiB));
  assert.ok(matches('Café Squares','SQUARE cafe'));assert.ok(!matches('Café Squares','circle cafe'));
});
test('AC-3/8 stale operations including ABA cannot overwrite or partially commit',()=>{
  const add={key:'p:a',expected:null,raw:JSON.stringify(p)};
  const first=changes([], [add]).rows;
  const edit={...add,expected:first[0].token};const second=changes(first,[edit]).rows;
  assert.throws(()=>changes(second,[{...add,key:'p:b'},edit]),Conflict);assert.equal(second.length,1);
  const many=changes([],Array.from({length:200},(_,i)=>({...add,key:'p:'+i}))).rows;
  assert.throws(()=>changes(many,[add]));assert.throws(()=>changes([], [add],256*MiB));
});
test('AC-7/9 complete batches and bounded share without project metadata',()=>{
  const list=Array.from({length:20},()=>copy(p));const file=projects=>bytes({format:'wall-art-backup',version:1,projects});
  assert.deepEqual(batch(file(list)),list);
  for(const bad of [[...list,p],[p,p],[p,{...copy(p),version:3}]])assert.throws(()=>batch(file(bad)));
  const link=share(design);assert.equal(shared(link).design,design);assert.notEqual(shared(link).projectId,p.projectId);
  for(const bad of [link+'=',link+'&mode=room',link.replace('v1','v2')])assert.throws(()=>shared(bad));
  assert.throws(()=>share(' '.repeat(32768)+design));
});
test('AC-12 gallery isolates invalid cards and bounds the dataset',()=>{
  const card={title:'First',author:'Maker',id:'one',rights:'owner-cleared',design};
  assert.equal(gallery(bytes([{...card,rights:null},{...card,design:'{}'},card,card])).length,1);
  assert.deepEqual(designOf(gallery(bytes([card]))[0].design),catalogue[0].definition);
  assert.throws(()=>gallery(bytes(Array(101).fill(card))));assert.throws(()=>gallery(new Uint8Array(32*MiB+1)));
});
