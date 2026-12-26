import {test,expect} from '@playwright/test';
import {catalogue} from '../../src/tools/wall-art/model/catalogue.ts';
import {designOf,share,source} from '../../src/tools/wall-art/projects/document.ts';
import {unzipSync} from 'fflate';
import {parseSavedDesign} from '../../src/tools/wall-art/model/design-file.ts';
import {readFile} from 'node:fs/promises';

test('WA-ASSET AC-5/7/8: local preview, crop, failed replacement and removal',async({page},info)=>{
  test.setTimeout(180000);
  const d=catalogue[0]!.definition;
  await page.goto('/'+share(source({...d,parameters:{...d.parameters,width:100,height:100,points:[]}})));
  await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await page.setViewportSize({width:320,height:640});
  if(!await page.locator('.settings-drawer[open]').count())await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.getByText('Local assets',{exact:true}).press('Enter');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Preview asset upgrade').press('Enter');
  await button('Confirm upgrade').press('Enter');
  const svg=page.getByLabel(/SVG outline ·/),image=page.getByLabel(/PNG or JPEG ·/);
  const file={name:'local.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>')};
  // Hold the first two normalization jobs to exercise cancellation and the real deadline.
  await page.evaluate(()=>{
    const send=Worker.prototype.postMessage,stop=Worker.prototype.terminate;
    const held=new Set<Worker>();
    let count=0;
    Worker.prototype.postMessage=function(this:Worker,...args:Parameters<typeof send>){
      if(args[0]?.file instanceof Blob && ++count<=2){held.add(this);return;}
      Reflect.apply(send,this,args);
    } as typeof send;
    Worker.prototype.terminate=function(){
      if(held.delete(this))document.body.dataset.stopped=String(count);
      stop.call(this);
    };
  });
  await svg.setInputFiles(file);
  await expect(page.getByText(/Reading and checking file/)).toBeVisible();
  await button('Cancel import').press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-stopped','1');
  await svg.setInputFiles(file);
  await expect(page.locator('.asset-controls [role=alert]')).toContainText('exceeded 10 seconds',{timeout:15000});
  await expect(page.locator('body')).toHaveAttribute('data-stopped','2');
  await svg.setInputFiles(file);
  await expect(page.getByLabel('Outline preview')).toBeVisible();
  await button('Cancel import').press('Enter');
  await expect(page.getByLabel('Outline preview')).toHaveCount(0);
  await page.emulateMedia({colorScheme:'dark'});
  await svg.setInputFiles(file);
  await page.getByLabel('Outline fit').selectOption('stretch');
  await image.setInputFiles({name:'sample.png',mimeType:'image/png',buffer:await page.screenshot()});
  await page.getByLabel('Crop Scale').fill('2');
  await page.getByLabel('Crop X').fill('0');
  await page.getByLabel('Image colours').press('Space');
  await page.screenshot({path:info.outputPath('crop.png')});
  await button('Accept assets').press('Enter');
  await expect(page.getByText('Assets accepted.')).toBeVisible({timeout:60000});
  await page.evaluate(()=>{
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(this:Worker,...args:Parameters<typeof send>){
      document.body.dataset.sent='yes';Reflect.apply(send,this,args);
    } as typeof send;
  });
  for(const checked of [false,true]){
    await page.getByLabel('Image colours').press('Space');
    await button('Accept assets').press('Enter');
    await expect(page.getByText('Assets accepted.')).toBeVisible();
    expect(await page.getByLabel('Image colours').isChecked()).toBe(checked);
    expect(await page.locator('body').getAttribute('data-sent')).toBeNull();
  }
  await image.setInputFiles({...file,name:'bad.png',mimeType:'image/png'});
  await expect(page.locator('.asset-controls [role=alert]')).toBeVisible();
  await button('Cancel import').press('Enter');
  const download=page.waitForEvent('download');await button('Save design JSON').click();
  const bytes=await readFile(await (await download).path());
  const saved=parseSavedDesign(bytes);
  if(saved.generatorVersion!==6)throw Error('Asset upgrade lost');
  expect(saved.image.crop).toEqual({x:0,y:.25,width:.5,height:.5});
  expect(saved.imageAssetId).toBeTruthy();
  expect(saved.outlineAssetId).toBeTruthy();
  const kit=page.locator('details.kit');
  await kit.locator('summary').first().press('Enter');
  await kit.getByLabel('Confirm actual printer limits').press('Space');
  await kit.getByText('Check fit').press('Enter');
  await expect(kit.getByRole('status')).toContainText('Fit checked',{timeout:15000});
  await kit.getByText('Prepare kit').press('Enter');
  await expect(kit.getByRole('status')).toContainText('Ready to download',{timeout:45000});
  const zip=page.waitForEvent('download');
  await kit.getByText(/Save zip .*revision/).click();
  const entries=unzipSync(await readFile(await (await zip).path()));
  const project=JSON.parse(new TextDecoder().decode(entries['project.json']));
  expect(designOf(project.design)).toEqual(saved);
  await button('Remove SVG and use panel outline').press('Enter');
  await button('Remove image and use surface and palette').press('Enter');
  await button('Accept assets').press('Enter');
  await expect(page.getByText(/Choose a local file. Nothing/)).toBeVisible({timeout:60000});
});
