import {test,expect,type Page} from '@playwright/test';
import {DEFAULT_PARAMETERS_V4} from '../../src/tools/wall-art/model/parameters-v4.ts';
import {fresh,source,share} from '../../src/tools/wall-art/projects/document.ts';

const design=source({modelSchemaVersion:4,generatorVersion:4,parameters:{...DEFAULT_PARAMETERS_V4,width:100,height:100}});
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
test('AC4 inaccessible storage leaves the project file available',async({page})=>{
  test.setTimeout(180000);
  await page.addInitScript(()=>{IDBFactory.prototype.open=()=>{throw new DOMException('Storage denied','SecurityError');};});
  await page.goto('/'+share(design));await visit(page);
  await expect(page.locator('.projects [role=alert]')).toContainText('Storage denied');
  const download=page.waitForEvent('download');await button(page,'Save project file').click();
  expect((await download).suggestedFilename()).toBe('wall-art-project.json');
  await expect(page).toHaveURL(/share=/);
});
async function start(page:Page){
  await page.goto('/'+share(design));await expect(page).toHaveURL(/#design$/,{timeout:120000});await visit(page);
}
test('AC4/11 aborted and quota writes retain the saved version; lifecycle and saved Undo',async({page})=>{
  test.setTimeout(180000);await start(page);
  const article=page.locator('.projects article');await button(page,'Save project').click();await expect(article).toContainText('Untitled');
  page.once('dialog',d=>d.accept('Changed'));await button(page,'Edit title').click();
  await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put;let attempt=0;
    IDBObjectStore.prototype.put=function(value,key){
      if(value.key.startsWith('p:')){
        if(++attempt===1){this.transaction.abort();throw Error('Interrupted');}
        if(attempt===2)throw new DOMException('Quota exceeded','QuotaExceededError');
      }
      return original.call(this,value,key);
    };
  });
  for(const message of ['Interrupted','Quota']){
    await button(page,'Save project').click();await expect(page.locator('.projects [role=alert]')).toContainText(message);
    await expect(article).toContainText('Untitled');
  }
  await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));dispatchEvent(new Event('pagehide'));});
  await expect(article).toContainText('Changed');await button(page,'Undo saved update').click();
  await expect(article).toContainText('Untitled');await expect(page.locator('.projects')).toContainText('Changed · Unsaved changes');
  await page.getByLabel(/Autosave existing/).uncheck();await page.keyboard.press('Escape');await button(page,'Projects').click();
  await expect(article).toContainText('Untitled');
});
test('AC6/7 atomic backup cancellation, invalid member, import and project open',async({page})=>{
  test.setTimeout(180000);await start(page);
  const a=fresh(design,'Portable'),b=fresh(design,'Second');
  const file=(value:unknown)=>({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
  const backup=(projects:unknown[])=>page.getByLabel('Import backup').setInputFiles(file({format:'wall-art-backup',version:1,projects}));
  const articles=page.locator('.projects article');
  await backup([a,{...b,version:2}]);await expect(page.locator('.projects [role=alert]')).toContainText('Unsupported');await expect(articles).toHaveCount(0);
  await backup([a,b]);await button(page,'Cancel import').click();await expect(page.locator('.projects [role=alert]')).toContainText('cancelled');await expect(articles).toHaveCount(0);
  page.once('dialog',d=>d.accept());await backup([a,b]);await expect(articles).toHaveCount(2,{timeout:120000});
  page.once('dialog',d=>d.accept());await page.getByLabel('Open project file').setInputFiles(file(a));
  await expect(page.locator('.projects')).not.toBeVisible({timeout:120000});await button(page,'Projects').click();
  await expect(page.locator('.projects')).toContainText('Portable · Unsaved project');
});
test('AC9/10/12 manual copy, narrow gallery open and Room Back',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:320,height:650});
  await page.route('**/gallery.json',r=>r.fulfill({json:[{}, {title:'Trial',id:'trial',rights:'owner-cleared',author:'Maker',design}]}));
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  const leaked:string[]=[];page.on('request',r=>{if(r.url().includes('share='))leaked.push(r.url());});
  await start(page);await button(page,'Copy design link').press('Enter');
  await expect(page.getByRole('textbox',{name:'Design link'})).toHaveValue(new URL(share(design),page.url()).href);
  await page.getByText('Community gallery',{exact:true}).press('Enter');page.once('dialog',d=>d.accept());
  await button(page,'Trial by Maker').press('Enter');await expect(page.locator('.projects')).not.toBeVisible({timeout:120000});
  await button(page,'Projects').click();await expect(page.locator('.projects')).toContainText('Based on Trial by Maker');
  expect(await page.locator('.projects').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');await expect(button(page,'Projects')).toBeFocused();await page.locator('.settings-drawer > summary').click();
  await button(page,'View tools').click();await button(page,'Room view').click();await expect(page).toHaveURL(/#design\?mode=room$/);await page.goBack();
  await expect(button(page,'Room view')).toBeFocused();expect(leaked).toEqual([]);
});
async function visit(p:Page){
  if(!await p.locator('.settings-drawer[open]').count())await p.locator('.settings-drawer > summary').click();
  await expect(button(p,'Save design JSON')).toBeEnabled({timeout:120000});
  await button(p,'Projects').click();
  await expect(button(p,'Save project')).toBeEnabled();
}
test('AC1–4/8/9/11 projects survive reload and reject stale updates',async({page,context})=>{
  test.setTimeout(180000);
  await page.goto('/'+share(design));await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await visit(page);
  const dialog=page.locator('.projects');
  page.once('dialog',d=>d.accept('Café mural'));await button(page,'Edit title').click();
  await button(page,'Save project').click();
  await expect(dialog.locator('article')).toContainText('Café mural');
  await page.getByLabel('Search projects').fill('square cafe');await button(page,'Grid view').click();
  await expect(dialog.locator('article')).toContainText('100 × 100 mm');
  await button(page,'Clear search').click();
  await page.getByLabel('Search projects').fill('MURAL cafe');await expect(dialog.locator('article')).toHaveCount(1);
  await page.reload();await visit(page);
  await expect(dialog.getByText(/Café mural · Saved/)).toBeVisible();
  const other=await context.newPage();await other.goto('/'+share(design));await expect(other).toHaveURL(/#design$/,{timeout:120000});await visit(other);
  other.once('dialog',d=>d.accept('Second tab'));await button(other,'Rename').click();
  await expect(other.locator('article')).toContainText('Second tab');
  await button(page,'Save project').click();await expect(dialog.getByRole('alert')).toContainText('another tab');
  await button(page,'Save as copy').click();await page.getByLabel('Search projects').fill('');
  await expect(dialog.locator('article')).toHaveCount(2);
  page.once('dialog',d=>d.accept());await dialog.locator('article').filter({hasText:'copy'}).getByText('Delete').click();
  await expect(dialog.locator('article')).toHaveCount(1);await button(page,'Undo delete').click();
  await expect(dialog.locator('article')).toHaveCount(2);
  page.once('dialog',d=>d.accept());await dialog.locator('article').filter({hasText:'copy'}).getByText('Delete').click();
  await button(page,'Dismiss deletion notice').press('Enter');
  await expect(button(page,'Undo delete')).toHaveCount(0);
  await dialog.getByText('Session deletions',{exact:true}).press('Enter');
  await button(page,'Restore project').press('Enter');
  await expect(dialog.locator('article')).toHaveCount(2);
});
