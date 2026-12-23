/** Local Windows production catalogue review. Run against npm run preview on port 4173. */
import {chromium,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {monitorBrowserMemory} from './browser-memory-sampler.mjs';
import {catalogue,shortcuts} from '../src/tools/wall-art/model/catalogue.ts';
import {parseSavedDesign} from '../src/tools/wall-art/model/design-file.ts';
import {unzipSync,strFromU8} from 'fflate';

const browser=await chromium.launch({channel:'chromium',headless:false,args:['--use-angle=d3d11','--force-low-power-gpu']});
const memory=monitorBrowserMemory(await browser.newBrowserCDPSession(),2_000_000_000,()=>browser.close());
try {
  const page=await browser.newPage();
  const drawer=page.locator('.settings-drawer > summary');
  const button=name=>page.getByRole('button',{name,exact:true});
  const save=button('Save design JSON');
  const capture=name=>page.screenshot({path:`artifacts/editor/${name}.png`});
  const start=performance.now();
  await page.addInitScript(()=>{
    const post=Worker.prototype.postMessage;
    window.messages=0;
    Worker.prototype.postMessage=function(...args){window.messages++;return post.apply(this,args);};
  });
  await page.goto('http://127.0.0.1:4173');
  await drawer.click();
  await expect(save).toBeEnabled({timeout:120000});
  console.log('cold ms',performance.now()-start);
  if(process.argv.includes('--inspection')){
    const digests=async()=>{
      const result={};
      for(const format of ['STL','3MF','STEP']){
        const download=page.waitForEvent('download',{timeout:120000});
        await button(`Export ${format}`).click();
        const bytes=await readFile(await (await download).path());
        const content=format==='3MF'?unzipSync(bytes)['3D/3dmodel.model']:
          format==='STEP'?bytes.toString().split('DATA;')[1]:bytes;
        expect(content.length).toBeGreaterThan(1000);
        result[format]=createHash('sha256').update(content).digest('hex');
        await button('Release downloaded file').click();
      }
      return result;
    };
    const before=await digests();
    await drawer.click();
    await button('View tools').click();
    await page.getByLabel('Wireframe').check();
    await button('Close tools').click();
    await button('Room view').click();
    await button('Exit').click();
    await drawer.click();
    const after=await digests();
    console.log({before,after});
    expect(after).toEqual(before);
  }else if(process.argv.includes('--exports')){
    await page.getByText('Colours',{exact:true}).click();
    const count=await page.evaluate(()=>window.messages);
    await page.getByRole('combobox',{name:'Bands'}).selectOption('1');
    await button('Lagoon').click();
    expect(await page.evaluate(()=>window.messages)).toBe(count);
    for(const format of ['3MF','STL']){
      await expect(button(`Export ${format}`)).toBeEnabled();
      const download=page.waitForEvent('download');
      await page.evaluate(format=>{
        const click=name=>[...document.querySelectorAll('button')].find(b=>b.textContent===name).click();
        click(`Export ${format}`);
        click(format==='3MF'?'Sandstone':'Lagoon');
      },format);
      const file=await download;
      await file.saveAs(`artifacts/editor/pinned.${format.toLowerCase()}`);
      if(format==='3MF'){
        const xml=strFromU8(unzipSync(await readFile(await file.path()))['3D/3dmodel.model']);
        expect(xml).toContain('displaycolor="#163D48"');
        expect(xml.match(/pindex="0"/g)).toHaveLength(100);
      }else{
        const groups=page.waitForEvent('download');await button('Download STL colour groups').click();
        const {parts}=JSON.parse(await readFile(await (await groups).path(),'utf8'));
        expect(parts).toHaveLength(100);expect(parts.every(p=>p.material.colour==='#24364B')).toBe(true);
      }
      await button('Release downloaded file').click();
    }
    await drawer.click();
    for(const action of ['Back','Exit','Escape']){
      await button('Room view').click();
      if(action==='Back')await page.goBack();
      else if(action==='Exit')await button('Exit').click();
      else await page.keyboard.press('Escape');
      await expect(button('Room view')).toBeFocused();
    }
    await page.locator('.model-canvas canvas').evaluate(canvas=>canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await button('Restore preview').click();
    await expect(page.locator('.model-canvas canvas')).toBeVisible();
    await drawer.click();
    await page.getByText('Design and presets',{exact:true}).click();
    await button(`Start ${catalogue[0].title}`).click();
    const cancel=button('Cancel generation');
    await expect(cancel).toBeVisible();
    const t=performance.now();await cancel.click();await expect(save).toBeEnabled();
    console.log('UI cancel ms',performance.now()-t);
    await button(`Start ${catalogue[0].title}`).click();
    await expect(save).toBeEnabled({timeout:120000});
    await button('Undo edit').click();
    await expect(save).toBeEnabled({timeout:120000});
    const restored=page.waitForEvent('download');await save.click();
    const old=parseSavedDesign(await readFile(await (await restored).path()));
    expect(old.palette.colours[0]).toBe('#163D48');expect(old.parameters.points).toHaveLength(0);
  }else{
  await page.getByText('Design and presets',{exact:true}).click();
  await page.getByText('All 23 presets',{exact:true}).click();
  for(const [id,shortcut] of [...catalogue.map(item=>[item.id,false]),...shortcuts.map(id=>[id,true])]){
    const item=catalogue.find(q=>q.id===id);
    const t=performance.now();
    await button(shortcut?`Start ${item.title}`:`${id} · ${item.title}`).click();
    await expect(page.getByText(`Baseline: ${item.title}`,{exact:true})).toBeVisible({timeout:120000});
    console.log(id,shortcut?'shortcut':'recipe',performance.now()-t);
    const download=page.waitForEvent('download');
    await save.click();
    expect(parseSavedDesign(await readFile(await (await download).path()))).toEqual(item.definition);
    await drawer.click();
    await capture(id+(shortcut?'-shortcut':''));
    await drawer.click();
  }
  for(const colorScheme of ['light','dark'])for(const width of [320,390,768,1280,1920]){
    await page.emulateMedia({colorScheme});
    await page.setViewportSize({width,height:width===768?360:800});
    await capture(`${colorScheme}-${width}`);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.emulateMedia({forcedColors:'active'});
  await capture('forced');
  }
} finally {
  const report=await memory.stop();console.log(report);await browser.close();expect(report.failure).toBeFalsy();
}
