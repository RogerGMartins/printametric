import test from 'node:test';
import assert from 'node:assert/strict';
import {language} from '../src/app/language.ts';
import {topics,italianTopics} from '../src/tools/wall-art/help.ts';
import {decimal} from '../src/tools/wall-art/editor/definition-drafts.ts';
import {italianFailure} from '../src/tools/wall-art/editor/messages.ts';

test('WA-SUPPORT AC-3: error ranges retain signs and limits; unknown details stay available',()=>{
  assert.equal(italianFailure('Set lean between -2.5 and 3.25.'),'Imposta lean tra -2,5 e 3,25.');
  assert.equal(italianFailure('Use 1-80 plain text characters.'),'Usa da 1 a 80 caratteri di testo semplice.');
  assert.equal(italianFailure('Set lean between -2.5 and 3.25. CAD detail'),undefined);
});

test('WA-SUPPORT AC-1/3: help coverage and locale selection',()=>{
  assert.equal(language('auto','IT-ch'),'it');
  assert.equal(language('auto','itx'),'en');
  assert.equal(language('en','it-IT'),'en');
  assert.equal(language('it','fr'),'it');
  assert.deepEqual(Object.keys(italianTopics).sort(),topics.map(([title])=>title).sort());
  for(const [title,body] of topics)assert.ok(italianTopics[title][1]&&italianTopics[title][1]!==body);
});
test('WA-SUPPORT AC-3: numeric drafts reject ambiguous grouping and mixed separators',()=>{
  assert.equal(decimal('12,5','it'),'12.5');
  assert.equal(decimal('12.5','en'),'12.5');
  assert.equal(decimal('0,125','it'),'0.125');
  for(const locale of ['it','en'])for(const s of ['1,200','1.200,00','1,200.00','1 200','NaN','Infinity','1e900'])assert.equal(decimal(s,locale),'');
});
