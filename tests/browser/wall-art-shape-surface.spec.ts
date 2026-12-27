/** Integrated generator-3 controls, real workers, files and final-solid downloads. */
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { unzipSync, strFromU8 } from 'fflate';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { serializeVersionedDesign, parseSavedDesign as parseVersionedDesign } from '../../src/tools/wall-art/model/design-file.ts';
import { defaultPalette } from '../../src/tools/wall-art/model/colour.ts';
import { DEFAULT_PARAMETERS_V3 } from '../../src/tools/wall-art/model/parameters-v3.ts';
import { DEFAULT_PARAMETERS_V4,newInfluence } from '../../src/tools/wall-art/model/parameters-v4.ts';
import { DEFAULT_PARAMETERS_V2 } from '../../src/tools/wall-art/model/parameters-v2.ts';
import { DEFAULT_PARAMETERS } from '../../src/tools/wall-art/model/parameters.ts';
import type { DesignDefinition, SavedDefinition } from '../../src/tools/wall-art/model/definition.ts';

const small:Extract<DesignDefinition,{generatorVersion:3}>={modelSchemaVersion:3,generatorVersion:3,parameters:{...DEFAULT_PARAMETERS_V3,width:100,height:100,topRatio:.8}};
async function load(page:Page,definition:SavedDefinition){
  if(await page.locator('.design-advanced:not([open]) > summary').isVisible())await page.locator('.design-advanced > summary').click();
  if(await page.locator('.design-export:not([open]) > summary').isVisible())await page.locator('.design-export > summary').click();
  await page.getByLabel('Load design JSON').setInputFiles({name:'design.json',mimeType:'application/json',buffer:Buffer.from(serializeVersionedDesign(definition))});
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled({timeout:120000});
}
async function save(page:Page){
  const promise=page.waitForEvent('download');await page.getByRole('button',{name:'Save design JSON',exact:true}).click();
  return await readFile((await (await promise).path())!);
}

test('palette, weight and inspection keep accepted geometry',async({page},info)=>{
  test.setTimeout(120000);
  await page.goto('/');
  const drawer=page.locator('.settings-drawer > summary');
  await load(page,{modelSchemaVersion:5,generatorVersion:4,parameters:{...DEFAULT_PARAMETERS_V4,width:100,height:100},palette:defaultPalette()});
  const workers=page.workers();
  await page.locator('.design-advanced').getByText('Colours',{exact:true}).press('Enter');
  for(let n=1;n<=8;n++){
    await page.getByRole('combobox',{name:'Bands'}).selectOption(String(n));
    await page.getByRole('button',{name:`Band ${n}`,exact:true}).click();
  }
  await page.getByRole('combobox',{name:'Assignment'}).selectOption('gradient');
  await page.getByLabel('Hex colour').fill('#FFCC44');await page.getByLabel('Hex colour').press('Tab');
  const bytes=await save(page);
  expect(parseVersionedDesign(bytes)).toMatchObject({palette:{bandCount:8,colours:expect.arrayContaining(['#FFCC44'])}});
  await page.getByText('Build plate and statistics').click();
  await page.getByLabel('Density (g/cm³)').fill('');await expect(page.getByText(/Weight: unavailable/)).toBeVisible();
  expect(page.workers()).toEqual(workers);
  await drawer.click();
  await page.getByText('View tools',{exact:true}).click();await page.getByLabel('Wireframe').check();await page.keyboard.press('Escape');
  await page.getByText('View tools',{exact:true}).click();
  const room=page.getByRole('button',{name:'Room view'});await room.click();
  await expect(page.getByRole('dialog')).toBeVisible();await page.screenshot({path:info.outputPath('room.png')});
  await page.keyboard.press('Escape');await expect(room).toBeFocused();
  await drawer.click();expect(await save(page)).toEqual(bytes);
  for(const width of [320,390,768,1280,1920]){
    await page.setViewportSize({width,height:width===768?420:800});
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth',width);
    await page.screenshot({path:info.outputPath(`palette-${width}.png`)});
  }
});

test('movement points support keyboard editing, limits and one action undo',async({page})=>{
  test.setTimeout(120000);await page.goto('/');
  await load(page,{modelSchemaVersion:4,generatorVersion:4,parameters:{...DEFAULT_PARAMETERS_V4,width:100,height:100,topRatio:.6}});
  await page.locator('.design-advanced').getByText('Movement',{exact:true}).press('Enter');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Add point').press('Enter');
  await expect(page.locator('[data-handle="center"]')).toBeVisible();
  await page.getByLabel('Point type').selectOption('flow');
  await expect(button('Save design JSON')).toBeEnabled({timeout:30000});
  const saved=parseVersionedDesign(await save(page));if(saved.generatorVersion!==4)throw Error('Expected generator 4');
  expect(saved.parameters.points[0]).toMatchObject({type:'flow',radius:33,fade:50});
  for(let i=1;i<8;i++)await button('Clone point').press('Enter');
  await expect(button('Clone point')).toBeDisabled();await expect(button('Add point')).toBeDisabled();
  await button('Remove point').press('Enter');await expect(button('Clone point')).toBeEnabled();
  await button('Undo movement').press('Enter');await expect(button('Clone point')).toBeDisabled();
});

test('movement handles use assembly coordinates, cancel and undo independently',async({page},info)=>{
  test.setTimeout(150000);await page.goto('/');
  const points=Array.from({length:8},(_,i)=>({...newInfluence(DEFAULT_PARAMETERS_V4,`p${i}`),strength:i%2?-2:3,radius:65,fade:100,opening:i/4-1}));
  await load(page,{modelSchemaVersion:4,generatorVersion:4,parameters:{...DEFAULT_PARAMETERS_V4,points}});
  await page.locator('.design-advanced').getByText('Movement',{exact:true}).press('Enter');
  await page.getByRole('button',{name:'Select 1: swirl'}).press('Enter');
  const plan=page.locator('.plan-drawing');await expect(plan).toBeVisible();
  const drawer=page.locator('.settings-drawer > summary');await drawer.click();
  async function drag(start:number,x:number,y:number,cancel=false){
    const [a,b]=await plan.evaluate((svg,coords)=>coords.map(([x,y])=>{
      const p=new DOMPoint(x,-y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!);return {x:p.x,y:p.y};
    }),[[start,0],[x,y]] as [number,number][]);
    await page.mouse.move(a!.x,a!.y);await page.mouse.down();await page.mouse.move(b!.x,b!.y);
    if(cancel)await page.keyboard.press('Escape');await page.mouse.up();
  }
  async function undo(){await drawer.click();await page.getByRole('button',{name:'Undo movement'}).press('Enter');await drawer.click();}
  const x=page.getByLabel('Center X (mm)');
  await drag(0,85,-60,true);await expect(x).toHaveValue('0');
  await drag(0,85,-60);await expect(x).toHaveValue('85');await expect(page.getByLabel('Center Y (mm)')).toHaveValue('-60');
  await undo();await expect(x).toHaveValue('0');
  await drag(65,85,0);await expect(page.getByLabel('Radius (mm)',{exact:true})).toHaveValue('85');
  await undo();await drag(165,215,0);await expect(page.getByLabel('Fade (mm)')).toHaveValue('150');
  await undo();await expect(page.getByLabel('Fade (mm)')).toHaveValue('100');
  await page.screenshot({path:info.outputPath('movement.png')});
  await page.setViewportSize({width:320,height:720});await drawer.click();await x.scrollIntoViewIfNeeded();
  await expect(x).toBeInViewport();await expect(plan).toBeInViewport();
  await page.screenshot({path:info.outputPath('movement-320.png')});
});

test('fresh generator 4 uses the approved starter and saves actual accepted parameters',async({page})=>{
  test.setTimeout(120000);await page.goto('/');
  await expect(page.getByLabel('Top size (%)',{exact:true})).toHaveValue('10');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled({timeout:120000});
  const palette=defaultPalette();
  palette.colours[0]='#E5E0D5';
  expect(parseVersionedDesign(await save(page))).toEqual({modelSchemaVersion:5,generatorVersion:4,
    parameters:{...DEFAULT_PARAMETERS_V4,width:250,height:250,gap:2.5,family:'dome',minimumRelief:12,depth:43,plinthEnabled:false,concavity:1,topRatio:.1},
    palette:{...palette,bandCount:1}});
  await expect(page.getByLabel('Model status')).toContainText('Accepted generator 4 · dome · 25 parts');
  await expect(page.locator('.model-canvas canvas')).toBeVisible();
});

test('every family and arm count stays keyboard-editable while surface amplitude is inactive',async({page})=>{
  test.setTimeout(120000);await page.goto('/');
  await load(page,{...small,parameters:{...small.parameters,depth:0,concavity:1}});
  const family=page.getByLabel('Surface family');
  for(const value of ['wave','dunes','ring','dome','spiral','ridges','random']){
    await family.selectOption(value);await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
    await expect(page.getByText('Surface settings are retained; they do not change height while amplitude is 0.',{exact:true})).toBeVisible();
  }
  await page.getByText('Advanced surface',{exact:true}).press('Enter');
  const arms=page.getByLabel('Spiral arms',{exact:true});await arms.fill('1');await arms.press('Enter');
  for(let value=2;value<=16;value++){await arms.press('ArrowUp');await arms.press('Enter');await expect(arms).toHaveValue(String(value));}
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled({timeout:30000});
  const saved=parseVersionedDesign(await save(page));if(saved.generatorVersion!==3)throw Error('Expected generator 3');
  expect(saved.parameters.spiralArms).toBe(16);expect(saved.parameters.family).toBe('random');expect(saved.parameters.depth).toBe(0);
});

for(const colorScheme of ['light','dark'] as const)test(`320px ${colorScheme} surface drafts, inactive controls, range keyboard and recovery`,async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:320,height:800});await page.emulateMedia({colorScheme});
  await page.goto('/');await page.locator('.settings-drawer > summary').click();await load(page,small);
  const top=page.getByLabel('Top size (%)',{exact:true});await top.fill('37.12345');await top.press('Enter');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await expect(top).toHaveValue('37.12345');expect(parseVersionedDesign(await save(page)).parameters.topRatio).toBe(.3712345);
  await page.getByLabel('Top size range',{exact:true}).press('End');
  await expect(top).toHaveValue('100');await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await page.getByText('Advanced shape',{exact:true}).press('Enter');
  await page.getByLabel('Planar tops',{exact:true}).press('Space');
  await expect(page.getByText('No effect: stepped tops are already horizontal. Your choice is retained.',{exact:true})).toBeVisible();
  const blend=page.getByLabel('Top blend (%)',{exact:true});await blend.fill('50');await blend.press('Enter');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await expect(page.getByText('One flat face per top; it may slope.',{exact:true})).toBeVisible();
  await page.getByLabel('Top blend range',{exact:true}).press('Home');await expect(blend).toHaveValue('0');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await page.getByLabel('Top blend range',{exact:true}).press('End');await expect(blend).toHaveValue('100');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await page.getByLabel('Surface family').selectOption('dome');
  await expect(page.getByLabel('Pattern density',{exact:true})).toBeEnabled();
  await page.getByText('Advanced surface',{exact:true}).press('Enter');
  const seed=page.getByLabel('Surface seed',{exact:true});await expect(seed).toBeEnabled();
  await seed.fill('0');await seed.press('Enter');await expect(page.locator('#wall-art-error')).toBeVisible();
  await page.getByText('Advanced surface',{exact:true}).click();await page.locator('.settings-drawer > summary').click();
  await page.getByRole('button',{name:'Review model settings'}).press('Enter');await expect(seed).toBeFocused();await expect(seed).toHaveValue('0');
  await seed.fill('5000');await seed.press('Enter');await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  await page.getByText('Advanced layout and identification',{exact:true}).press('Enter');
  const layoutSeed=page.getByLabel('Layout seed',{exact:true});await layoutSeed.fill('9999');await layoutSeed.press('Enter');
  await expect(page.getByRole('button',{name:'Save design JSON',exact:true})).toBeEnabled();
  const bytes=await save(page),definition=parseVersionedDesign(bytes);expect(definition.generatorVersion).toBe(3);
  if(definition.generatorVersion!==3)throw Error('Expected generator 3');expect(definition.parameters.surfaceSeed).toBe(5000);expect(definition.parameters.seed).toBe(9999);
  await load(page,definition);expect(await save(page)).toEqual(bytes);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('invalid bare material retains the source; floor-only failure remains a map-only part',async({page})=>{
  test.setTimeout(120000);await page.goto('/');await load(page,small);
  const original=await save(page);
  const bad={...small,parameters:{...small.parameters,plinthEnabled:false,minimumRelief:.5,depth:.1}};
  await page.getByLabel('Load design JSON').setInputFiles({name:'thin.json',mimeType:'application/json',buffer:Buffer.from(serializeVersionedDesign(bad))});
  await expect(page.locator('#wall-art-error')).toContainText('Part',{timeout:30000});await expect(page.getByLabel('Model status')).toContainText('Previous valid design');
  await page.getByRole('button',{name:'Revert to accepted design'}).click();expect(await save(page)).toEqual(original);
  await load(page,{...bad,parameters:{...bad.parameters,minimumRelief:1.3}});
  await expect(page.getByRole('button',{name:'Export STL',exact:true})).toBeEnabled();
  await page.locator('.settings-drawer > summary').click();await page.getByRole('button',{name:'Review map-only parts'}).click();
  await expect(page.getByText('This valid part is too thin for the requested underside cuts. Number and arrow were omitted.',{exact:true})).toBeVisible();
  await expect(page.getByLabel('Part number',{exact:true})).toHaveValue('1');
  await expect(page.getByLabel('Part number',{exact:true})).toBeFocused();
});

for(const sourceVersion of [1,2] as const)for(const colorScheme of ['light','dark'] as const)test(`320px ${colorScheme} generator ${sourceVersion} upgrades directly with keyboard confirmation and saved replay`,async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:320,height:800});await page.emulateMedia({colorScheme});await page.goto('/');await page.locator('.settings-drawer > summary').press('Enter');
  const old:DesignDefinition=sourceVersion===1
    ?{modelSchemaVersion:1,generatorVersion:1,parameters:{...DEFAULT_PARAMETERS,width:100,height:100,seed:5000,topRatio:.37}}
    :{modelSchemaVersion:2,generatorVersion:2,parameters:{...DEFAULT_PARAMETERS_V2,width:100,height:100,seed:5000,topRatio:.37}};
  await load(page,old);const original=await save(page);
  await page.getByRole('button',{name:'Preview upgrade to generator 4'}).press('Enter');await expect(page.getByRole('button',{name:'Confirm upgrade'})).toBeVisible({timeout:30000});
  await expect(page.getByLabel('Model status')).toContainText('4 part identities matched');await expect(page.getByRole('button',{name:'Export STEP',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Cancel upgrade',exact:true}).press('Enter');expect(await save(page)).toEqual(original);
  await page.getByRole('button',{name:'Preview upgrade to generator 4'}).press('Enter');await page.getByRole('button',{name:'Confirm upgrade'}).press('Enter');
  await expect(page.getByLabel('Top size (%)',{exact:true})).toHaveValue('37');await expect(page.getByLabel('Surface amplitude (mm)',{exact:true})).toHaveValue('0');
  await expect(page.getByLabel('Side curvature',{exact:true})).toHaveValue('1');const upgraded=parseVersionedDesign(await save(page));expect(upgraded.generatorVersion).toBe(4);
  await load(page,upgraded);expect(parseVersionedDesign(await save(page))).toEqual(upgraded);
  await load(page,old);expect(await save(page)).toEqual(original);
});

test('curved generator 3 downloads STEP, STL and 3MF only on explicit actions',async({page})=>{
  test.setTimeout(120000);let downloads=0;page.on('download',()=>downloads++);
  await page.goto('/');await load(page,{...small,parameters:{...small.parameters,stepBlend:0}});
  expect(downloads).toBe(0);
  for(const format of ['STEP','STL','3MF']){
    const promise=page.waitForEvent('download');await page.getByRole('button',{name:`Export ${format}`,exact:true}).click();
    const download=await promise;expect(await download.failure()).toBeNull();const bytes=await readFile((await download.path())!);
    if(format==='STEP'){expect(bytes.toString()).toContain('wa-g3-s:');expect(bytes.toString().match(/MANIFOLD_SOLID_BREP\s*\(/g)).toHaveLength(4);}
    else if(format==='STL'){
      const mesh=new STLLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
      try{mesh.computeBoundingBox();expect(mesh.boundingBox!.max.z).toBeGreaterThan(30);expect(mesh.boundingBox!.min.z).toBeCloseTo(0,4);}finally{mesh.dispose();}
    }else{const xml=strFromU8(unzipSync(bytes)['3D/3dmodel.model']);expect(xml.match(/<object /g)).toHaveLength(4);expect(xml).toContain('partnumber="wa-g3-s:');expect(xml).toContain('unit="millimeter"');}
    await page.getByRole('button',{name:'Release downloaded file'}).click();await expect(page.getByRole('button',{name:'Export STL',exact:true})).toBeEnabled();
  }
  expect(downloads).toBe(3);
});
