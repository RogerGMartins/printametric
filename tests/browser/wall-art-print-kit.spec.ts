import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {PDFDocument} from 'pdf-lib';
import {unzipSync} from 'fflate';
import {catalogue} from '../../src/tools/wall-art/model/catalogue.ts';
import {source,share} from '../../src/tools/wall-art/projects/document.ts';

test('WA-KIT AC-4/5/6/7/9: keyboard placement and real plate downloads',async({page},info)=>{
  test.setTimeout(180000);
  const d=catalogue[0]!.definition;
  await page.goto('/'+share(source({...d,parameters:{...d.parameters,width:100,height:100,points:[]}})));
  await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await page.setViewportSize({width:320,height:640});
  if(!await page.locator('.settings-drawer[open]').count())await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.locator('.kit summary').press('Enter');
  const k=page.locator('details.kit');
  await expect(k.getByText('Check fit')).toBeDisabled();
  await k.getByLabel('Confirm actual printer limits').press('Space');
  await k.getByText('Check fit').press('Enter');
  await expect(k.getByRole('status')).toContainText('Fit checked',{timeout:15000});
  await k.getByLabel('Part and plate').press('End');
  // Hold the selected stage long enough for deterministic keyboard cancellation.
  await page.evaluate(()=>{
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(this:Worker,input,transfer:Transferable[]=[]){
      if(input.job?.output==='zip'&&document.body.dataset.hold==='zip'){
        this.onmessage?.(new MessageEvent('message',{data:{stage:'Packaging and checking ZIP'}}));return;
      }
      if(input.job?.output==='sheet'&&document.body.dataset.hold==='fail'){
        this.onmessage?.(new MessageEvent('message',{data:{error:'Injected PDF failure'}}));return;
      }
      if(input.job?.output==='map'&&document.body.dataset.hold==='map')return;
      Reflect.apply(send,this,[input,transfer]);
    } as Worker['postMessage'];
    document.body.dataset.hold='zip';
  });
  await k.getByText('Prepare kit').press('Enter');
  await k.getByText('Stop ZIP').press('Enter');
  await expect(k.getByRole('status')).toContainText('cancelled');
  await expect(k.getByText(/Save zip/)).toHaveCount(0);
  await page.evaluate(()=>{document.body.dataset.hold='map';});
  await k.getByText('Download tiled map PDF').press('Enter');
  await k.getByText('Stop preparation').press('Enter');
  await expect(k.getByRole('status')).toContainText('cancelled');
  await k.getByText('Download tiled map PDF').press('Enter');
  await expect(k.getByText('Stop preparation')).toBeVisible();
  await page.getByLabel('Language',{exact:true}).selectOption('it');
  await expect(k.getByRole('status')).toContainText('Lingua cambiata');
  await expect(k.getByRole('img',{name:/Ingombri sul piano 1/})).toBeVisible();
  await expect(k.getByRole('img',{name:/Montaggio con pezzo/})).toBeVisible();
  await page.getByLabel('Lingua',{exact:true}).selectOption('en');
  await expect(k.getByLabel('Part and plate')).toBeVisible();
  await k.getByText('Download tiled map PDF').press('Enter');
  await k.getByText('Stop preparation').press('Enter');
  await expect(k.getByRole('status')).toContainText('cancelled');
  await expect(k.getByText(/Save map/)).toHaveCount(0);
  await k.getByText('Download tiled map PDF').press('Enter');
  await k.getByText('Change printer').press('Enter');
  await expect(k.getByLabel('Printer size')).toBeFocused();
  await expect(k.getByRole('status')).toContainText('cancelled');
  await expect(k.getByText(/Save map/)).toHaveCount(0);
  await k.getByLabel('Confirm actual printer limits').check();
  await k.getByText('Check fit').press('Enter');
  await expect(k.getByRole('status')).toContainText('Fit checked',{timeout:15000});
  await page.evaluate(()=>{document.body.dataset.hold='fail';});
  await k.getByText('Download print sheet PDF').press('Enter');
  await expect(k.getByRole('status')).toContainText('Injected PDF failure');
  await page.evaluate(()=>{delete document.body.dataset.hold;});
  await k.getByLabel('Landscape').check();
  await k.getByText(/Retry sheet revision/).press('Enter');
  await expect(k.getByText(/Save sheet · previous revision/)).toBeVisible();
  await k.getByLabel('Landscape').uncheck();
  await k.locator('svg').first().scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('kit.png')});
  for(const format of ['stl','step','3mf']){
    await k.getByLabel('Plate format').selectOption(format);
    await k.getByText('Prepare kit').press('Enter');
    await expect(k.getByRole('status')).toContainText('Ready to download',{timeout:45000});
    const download=page.waitForEvent('download');
    await k.getByText(/Save zip · revision/).click();
    const path=info.outputPath(`${format}.zip`);
    await (await download).saveAs(path);
    const entries=unzipSync(await readFile(path));
    const manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
    expect(manifest.parts).toHaveLength(4);
    for(const part of manifest.parts){
      expect(part.file).toMatch(new RegExp(`\\.${format}$`));
      expect(entries[part.file]!.length).toBeGreaterThan(100);
    }
    expect(entries['documents/assembly.pdf']).toBeDefined();
    expect(entries['project.json']).toBeDefined();
  }
  execFileSync(process.execPath,['tests/support/kit-reader.mjs',info.outputDir],{timeout:30000});
  for(const [role,label,count] of [['sheet','print sheet',2],['map','tiled map',1]] as const){
    await k.getByText(`Download ${label} PDF`).press('Enter');
    const download=page.waitForEvent('download');
    await k.getByText(new RegExp(`Save ${role}`)).press('Enter');
    const pdf=await PDFDocument.load(await readFile(await (await download).path()));
    expect(pdf.getPageCount()).toBe(count);
  }
  await page.locator('.settings-drawer > summary').click();
  for(const view of ['Print layout','Assembly']){
    await page.getByRole('link',{name:view,exact:true}).click();
    await page.locator('.kit-view select').press('End');
    await expect(page.locator('.kit-view svg').last()).toBeVisible();
    await page.screenshot({path:info.outputPath(`${view}.png`)});
  }
  await page.locator('.settings-drawer > summary').click();
  if(!await k.getByText('Change printer').isVisible())await k.locator('summary').press('Enter');
  await k.getByText('Change printer').click();
  await expect(k.getByLabel('Printer size')).toBeFocused();
  await k.getByLabel('Confirm actual printer limits').check();
  await expect(k.getByText('Prepare kit')).toHaveCount(0);
  for(const role of ['zip','sheet','map'])await expect(k.getByText(new RegExp(`Save ${role} · previous revision`))).toBeVisible();
});
