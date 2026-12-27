import {test,expect} from '@playwright/test';
import {catalogue} from '../../src/tools/wall-art/model/catalogue.ts';
import {proposeUpgradeV7} from '../../src/tools/wall-art/model/migrate-v4.ts';
import {source,share} from '../../src/tools/wall-art/projects/document.ts';
import {materials} from '../../src/tools/wall-art/integrations/materials.ts';
import {readFile} from 'node:fs/promises';
import {unzipSync} from 'fflate';

test('WA-INTEGRATE AC-5/7/8: local OrcaSlicer project and stale mapping',async({page},info)=>{
  test.setTimeout(180000);
  const d=catalogue[0]!.definition;
  await page.goto('/'+share(source({...d,palette:{...d.palette,bandCount:2,assignment:'gradient',gradientAngle:0},parameters:{...d.parameters,width:100,height:100,points:[]}})));
  await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await page.setViewportSize({width:320,height:640});
  if(!await page.locator('.settings-drawer[open]').count())await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.locator('.kit summary').press('Enter');
  const k=page.locator('details.kit');
  await k.getByLabel('Printer size').selectOption('A1');
  await k.getByLabel('Confirm actual printer limits').check();
  await k.getByText('Check fit').press('Enter');
  const review=k.getByLabel(/Confirm filament mapping/);
  await expect(k.getByText('Prepare OrcaSlicer project')).toBeDisabled();
  await review.press('Space');
  const external:string[]=[];
  page.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==new URL(page.url()).origin)external.push(r.method());});
  await k.getByText('Prepare OrcaSlicer project').press('Enter');
  const save=k.getByText('Save OrcaSlicer project');
  const download=page.waitForEvent('download');
  await save.press('Enter');
  const path=info.outputPath('project.3mf');
  await (await download).saveAs(path);
  expect(external).toEqual([]);
  const files=unzipSync(await readFile(path));
  const config=new TextDecoder().decode(files['Metadata/model_settings.config']);
  expect(config.match(/<plate>/g)).toHaveLength(2);
  expect(config.match(/<model_instance>/g)).toHaveLength(4);
  expect(config.match(/key="extruder" value="2"/g)).toHaveLength(2);
  await k.getByText('Change printer').press('Enter');
  await expect(save).toHaveCount(0);
  await k.getByLabel('Confirm actual printer limits').check();
  await k.getByText('Check fit').press('Enter');
  await expect(review).not.toBeChecked();
});

test('WA-INTEGRATE AC-1–4: choose all materials and replace same-size printer',async({page},info)=>{
  test.setTimeout(180000);
  const d=proposeUpgradeV7(catalogue[0]!.definition);
  await page.goto('/'+share(source({...d,parameters:{...d.parameters,width:100,height:100,points:[]}})));
  await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await page.setViewportSize({width:320,height:640});
  if(!await page.locator('.settings-drawer[open]').count())await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.locator('.design-advanced').getByText('Colours',{exact:true}).press('Enter');
  await page.evaluate(()=>{Worker.prototype.postMessage=()=>{throw Error('Unexpected CAD request');};});
  await page.getByText(/Upgrade to schema 8/).press('Enter');
  for(const name of ['Band 1','Frame']){
    const group=page.getByRole('group',{name:new RegExp(`^${name} material`)});
    for(const family of ['Standard','Matte']){
      const summary=group.locator('summary').filter({hasText:family});await summary.press('Enter');
      for(const m of materials.filter(m=>m.family.startsWith(family.toLowerCase()))){
        await group.getByRole('button',{name:m.displayName,exact:true}).press('Enter');
        await expect(summary).toContainText(m.displayName);
      }
      await summary.press('Enter');
    }
  }
  await page.screenshot({path:info.outputPath('materials.png')});
  const hex=page.getByLabel('Hex colour');await hex.fill('#123456');await hex.press('Tab');
  await expect(page.getByLabel('Filament label')).toHaveValue('Custom');
  await expect(page.getByText('Frame material · Bark')).toBeVisible();
  await page.getByText('Design and presets',{exact:true}).press('Enter');
  await page.getByRole('button',{name:'Undo edit',exact:true}).press('Enter');
  await expect(page.getByText('Band 1 material · Bark')).toBeVisible();
  await page.getByRole('button',{name:'Reset Shape',exact:true}).press('Enter');
  await expect(page.getByText('Frame material · Bark')).toBeVisible();
  await expect(page.getByText('Band 1 material · Bark')).toBeVisible();
  await page.getByText('Print layout and assembly',{exact:true}).press('Enter');
  const select=page.getByLabel('Printer size');await select.selectOption('A1');
  await page.getByLabel('Confirm actual printer limits').check();
  await select.selectOption('P1S');
  await expect(page.getByLabel('Confirm actual printer limits')).not.toBeChecked();
  await expect(page.getByLabel(/Keepouts \(counterclockwise XY rings/)).toHaveValue(/18,28/);
});
