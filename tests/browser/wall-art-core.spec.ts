// Real worker, renderer and user-action exports, against both served build and StrictMode.
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { serializeDesign } from '../../src/tools/wall-art/model/design-file.ts';
import { DEFAULT_PARAMETERS } from '../../src/tools/wall-art/model/parameters.ts';

// The core regressions intentionally exercise generator 1, including its camera
// and original file/export contracts. New sessions now start with generator 4.
async function openLegacyDesign(page:Page){
  await page.goto('/');
  await page.getByLabel('Load design JSON').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(serializeDesign({...DEFAULT_PARAMETERS}))});
  await expect(page.getByRole('button',{name:'Preview upgrade to generator 4'})).toBeEnabled({timeout:30000});
  await page.locator('.design-export > summary').click();
  await page.locator('.settings-drawer > summary').click();
}

test('WS-5 Blocks accepts 26% sharpness and 1.5 curvature at 43 mm',async({page})=>{
  test.setTimeout(150000);
  await page.goto('/');
  const quick=page.locator('.quick-design');
  await quick.getByRole('button',{name:'Blocks',exact:true}).click();
  await quick.getByLabel('Curvature').fill('1.5');
  const sharpness=quick.getByLabel('Sharpness');
  await sharpness.fill('26');
  await sharpness.press('Enter');
  const save=page.getByRole('button',{name:'Save design JSON'});
  await expect(save).toBeEnabled({timeout:120000});
  const download=page.waitForEvent('download');await save.click();
  const design=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(design.parameters).toMatchObject({family:'ridges',depth:43,topRatio:.74,concavity:1.5});
});

test('WS-7 vary movement alone, undo, and adjust the vortex centre',async({page})=>{
  await page.goto('/');
  const quick=page.locator('.quick-design');
  await quick.getByText('Randomize options').click();
  await quick.getByRole('checkbox',{name:'Shape'}).uncheck();
  await quick.getByRole('checkbox',{name:'Movement'}).check();
  await quick.getByRole('button',{name:'Randomize',exact:true}).click();
  await expect(quick.getByText('Movement · Wind')).toBeVisible();
  await expect(quick.getByRole('button',{name:'Spikes'})).toHaveAttribute('aria-pressed','true');
  await quick.getByText('Undo variation').click();
  await quick.getByText('Movement · None').click();
  await quick.getByText('Vortex',{exact:true}).click();
  const pad=quick.locator('.motion-pad');
  await pad.press('ArrowRight');
  await expect(pad).toHaveCSS('background-position','52% 50%');
});

test('WS-6/8 edit one block, keep its colour and height after global edits and reload',async({page})=>{
  test.setTimeout(180000);
  await page.goto('/');
  const target=page.getByLabel('Editing',{exact:true});
  const canvas=page.locator('.model-canvas canvas');
  await expect(page.getByRole('button',{name:'Save design JSON'})).toBeEnabled({timeout:85000});
  await canvas.click();
  await expect(page.getByText('Done',{exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await target.selectOption({index:13});
  const id=await target.inputValue();
  await page.getByRole('button',{name:'Blocks',exact:true}).click();
  await page.getByRole('button',{name:'Clay',exact:true}).click();
  await page.getByRole('slider',{name:'Block height'}).fill('65');
  await page.getByRole('slider',{name:'Block height'}).press('Enter');
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button',{name:'Sage',exact:true}).click();
  const save=page.getByRole('button',{name:'Save design JSON'});
  await expect(save).toBeEnabled({timeout:85000});
  const download=page.waitForEvent('download');await save.click();
  const buffer=await readFile(await (await download).path());
  const design=JSON.parse(buffer.toString());
  expect(design.blocks).toEqual({[id]:{height:65,topRatio:1,concavity:1,family:'ridges',colour:'#C16D51'}});
  expect(design.palette.colours[0]).toBe('#779581');
  await page.reload();
  await page.getByLabel('Load design JSON').setInputFiles({name:'block.json',mimeType:'application/json',buffer});
  await expect(save).toBeEnabled({timeout:85000});
  const quick=page.locator('.quick-design');
  await quick.getByText(/Frame & layout/).click();
  await quick.getByRole('button',{name:'Medium'}).click();
  await expect(quick.getByRole('button',{name:'Small'})).toHaveAttribute('aria-pressed','true');
  await expect(save).toBeEnabled();
  await target.selectOption(id);
  await expect(page.getByRole('slider',{name:'Block height'})).toHaveValue('65');
  await expect(page.getByRole('button',{name:'Clay',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Reset block'}).click();
  await expect(page.getByRole('button',{name:'Sage',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('WS-5 live drag changes pixels before release and saves only final CAD',async({page})=>{
  test.setTimeout(150000);
  await page.goto('/');
  await expect(page.locator('.design-advanced')).not.toHaveAttribute('open','');
  await page.getByRole('button',{name:'Ocean',exact:true}).click();
  await page.getByRole('button',{name:'Waves',exact:true}).click();
  const canvas=page.locator('.model-canvas canvas');
  await expect(canvas).toBeVisible();
  const box=(await page.locator('#quick-height').boundingBox())!;
  await page.mouse.move(box.x+box.width*.1,box.y+box.height/2);
  await page.mouse.down();
  const before=await canvas.screenshot();
  await page.mouse.move(box.x+box.width*.45,box.y+box.height/2,{steps:5});
  await expect.poll(async()=>before.equals(await canvas.screenshot())).toBe(false);
  const depth=Number(await page.locator('#quick-height').inputValue());
  const save=page.getByRole('button',{name:'Save design JSON'});
  await expect(save).toBeDisabled();
  await page.mouse.up();
  await expect(save).toBeEnabled({timeout:120000});
  const download=page.waitForEvent('download');await save.click();
  const design=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(design.parameters).toMatchObject({family:'wave',depth});
  expect(design.palette.colours[0]).toBe('#245A81');
});

// Measure the rendered silhouette, without exposing camera internals in production.
async function silhouette(page: Page) {
  // At DPR 1 the drawing buffer truncates fractional CSS pixels; clientHeight rounds.
  const size = await page.locator('.model-canvas').evaluate(el => {
    const {width, height} = el.getBoundingClientRect();
    return [Math.floor(width), Math.floor(height)];
  });
  await expect.poll(() => page.locator('.model-canvas canvas').evaluate((el: HTMLCanvasElement) => [el.width, el.height])).toEqual(size);
  return page.locator('.model-canvas canvas').evaluate(async (canvas: HTMLCanvasElement) => {
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const bitmap = await createImageBitmap(canvas);
    const copy = new OffscreenCanvas(bitmap.width, bitmap.height), ctx = copy.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0); bitmap.close();
    const pixels = ctx.getImageData(0, 0, copy.width, copy.height).data;
    let minX = copy.width, minY = copy.height, maxX = -1, maxY = -1;
    for (let y = 0; y < copy.height; y++) for (let x = 0; x < copy.width; x++) {
      if (pixels[(y * copy.width + x) * 4 + 3]! > 128) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
    return [maxX - minX + 1, maxY - minY + 1];
  });
}

for (const action of ['Zoom in', 'Zoom out', 'Rotate left', 'Rotate right']) {
  test(`${action} runs once per activation across generation and resize`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLegacyDesign(page);
    await page.getByRole('button',{name:'View tools'}).click();
    await page.getByRole('button', { name: 'Fit view', exact: true }).click();
    const initial = await silhouette(page);
    const button = page.getByRole('button', { name: action, exact: true });
    await button.focus(); await button.press('Enter');
    const activated = await silhouette(page);
    expect(activated[0]).toBeGreaterThan(100);
    expect(activated).not.toEqual(initial);
    await page.locator('.settings-drawer > summary').click();
    // The open column narrows the canvas. Compare like-sized views across edits.
    const withSettings = await silhouette(page);
    for (const seed of ['2', '3']) {
      // Seed changes the accepted revision but deliberately preserves geometry in v1.
      await page.getByLabel('Seed', { exact: true }).fill(seed);
      await page.getByLabel('Seed', { exact: true }).press('Enter');
      await expect(page.getByRole('button', { name: 'Export STL', exact: true })).toBeEnabled();
      await expect.poll(() => silhouette(page)).toEqual(withSettings);
    }
    await page.locator('.settings-drawer > summary').click();
    await expect.poll(() => silhouette(page)).toEqual(activated);
    await page.setViewportSize({ width: 1360, height: 800 });
    const viewport=await page.locator('.model-canvas').evaluate(el=>el.clientWidth);
    await expect(page.locator('.model-canvas canvas')).toHaveJSProperty('width', viewport);
    const resized = await silhouette(page);
    for (let axis = 0; axis < 2; axis++) expect(Math.abs(resized[axis]! - activated[axis]!)).toBeLessThanOrEqual(2);
    await button.focus(); await button.press('Enter');
    expect(await silhouette(page)).not.toEqual(resized);
    await page.screenshot({ path: testInfo.outputPath('camera-after-second-activation.png') });
    await page.locator('.settings-drawer > summary').click();
    const smallDesign = serializeDesign({ ...DEFAULT_PARAMETERS, width: 80, height: 80, pitch: 200, reliefHeight: 0 });
    await page.getByLabel('Load design JSON').setInputFiles({ name: 'small.json', mimeType: 'application/json', buffer: Buffer.from(smallDesign) });
    await expect(page.locator('dd').nth(1)).toHaveText('1');
    await page.locator('.settings-drawer > summary').click();
    const small = await silhouette(page);
    // Retain camera scale while keeping the smaller model inside the clipping planes.
    expect(small[0]).toBeGreaterThan(20); expect(small[1]).toBeGreaterThan(20);
    expect(small[0]).toBeLessThan(resized[0]! / 2);
    await page.screenshot({ path: testInfo.outputPath('camera-after-small-design.png') });
  });
}

test('core controls, retained revisions, JSON recovery, camera and all assembled exports', async ({ page, context }, testInfo) => {
  test.setTimeout(90_000);
  const errors: string[] = [], downloads: string[] = [];
  page.on('pageerror', error => errors.push(error.message)); page.on('download', d => downloads.push(d.suggestedFilename()));
  await openLegacyDesign(page);
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.getByRole('button',{name:'View tools'}).click();
  for (const name of ['Front view', 'Rotate left', 'Rotate right', 'Zoom in', 'Zoom out', 'Isometric view', 'Fit view']) await page.getByRole('button', { name, exact: true }).click();
  await page.locator('.settings-drawer > summary').click();
  await expect(page.locator('dd')).toHaveText(['497.5 × 497.5 × 30 mm', '100', 'Not available']);
  const width = page.getByLabel('Panel width (mm)'); await width.fill(''); await width.press('Enter');
  await expect(width).toHaveAttribute('aria-invalid', 'true'); await expect(page.getByRole('button', { name: 'Export STL', exact: true })).toBeDisabled();
  await page.locator('.settings-drawer > summary').click(); await page.getByRole('button', { name: 'Review model settings' }).click();
  await expect(width).toBeFocused(); await width.fill('250'); await width.press('Enter');
  await expect(page.locator('dd').nth(1)).toHaveText('50');
  await page.getByRole('link', { name: 'Assembly', exact: true }).click(); await expect(page.getByText('No assembly guidance yet', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Design', exact: true }).click(); await expect(width).toHaveValue('250');
  await page.getByLabel('Load design JSON').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"formatVersion":2}') });
  await expect(page.locator('#wall-art-error')).toBeVisible(); await expect(width).toHaveValue('250');
  await expect(page.locator('dd').nth(1)).toHaveText('50');
  await page.getByRole('button', { name: 'Revert to accepted design' }).click();
  const bytes = serializeDesign({ ...DEFAULT_PARAMETERS, width: 80, height: 80, pitch: 200, reliefHeight: 0 });
  await page.getByLabel('Load design JSON').setInputFiles({ name: 'one-part.json', mimeType: 'application/json', buffer: Buffer.from(bytes) });
  await expect(width).toHaveValue('80'); await expect(page.locator('dd').nth(1)).toHaveText('1');
  await expect(page.getByLabel('Top width ratio (ratio)')).toBeDisabled();
  expect(downloads).toEqual([]);
  await page.locator('.design-export > summary').click();
  for (const format of ['STEP', 'STL', '3MF', 'JSON']) {
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: format === 'JSON' ? 'Save design JSON' : `Export ${format}`, exact: true }).click();
    const downloaded = await pending, path = await downloaded.path(); if (!path) throw new Error('Missing download');
    const contents = await readFile(path); expect(contents.length).toBeGreaterThan(80);
    if (format === 'STEP') expect(contents.toString()).toContain('MANIFOLD_SOLID_BREP');
    if (format === 'STL') expect(contents.length).toBe(84 + contents.readUInt32LE(80) * 50);
    if (format === 'JSON') expect(JSON.parse(contents.toString()).parameters.width).toBe(80);
    if (format === '3MF') {
      // Independent reader runs in a browser (DOMParser), isolated from the application.
      const reader = await context.newPage(); await reader.goto('http://127.0.0.1:5273');
      const result = await reader.evaluate(async data => {
        const modulePath = '/node_modules/three/examples/jsm/loaders/3MFLoader.js';
        const { ThreeMFLoader } = await import(/* @vite-ignore */ modulePath);
        const object = new ThreeMFLoader().parse(new Uint8Array(data).buffer);
        const meshes: number[][] = [];
        object.traverse((child: { isMesh?: boolean; geometry: { computeBoundingBox(): void; boundingBox: { min: { toArray(): number[] }; max: { toArray(): number[] } } } }) => {
          if (child.isMesh) { child.geometry.computeBoundingBox(); meshes.push([...child.geometry.boundingBox.min.toArray(), ...child.geometry.boundingBox.max.toArray()]); }
        });
        return meshes;
      }, [...contents]);
      expect(result).toEqual([[-38.75, -38.75, 0, 38.75, 38.75, 10]]); await reader.close();
    }
  }
  expect(downloads).toHaveLength(4); expect(errors).toEqual([]);
  await testInfo.attach('core-checks', { body: 'Actual worker: generation, JSON, camera, three selected formats and independent browser 3MF reader passed.', contentType: 'text/plain' });
});

test('failed kernel retains controls and allows explicit ungenerated save; Retry recovers', async ({ page }) => {
  await page.route('**/*.wasm*', route => route.abort());
  await page.goto('/'); await expect(page.getByText('CAD unavailable.', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.settings-drawer')).toHaveAttribute('open','');
  await page.locator('.design-export > summary').click();
  await expect(page.getByRole('button', { name: 'Export STEP' })).toBeDisabled();
  const pending = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save ungenerated parameters' }).click();
  expect((await pending).suggestedFilename()).toBe('wall-art-ungenerated.json');
  await page.unroute('**/*.wasm*'); await page.getByRole('button', { name: 'Retry generation', exact: true }).click();
  await expect(page.getByText('Model ready.', { exact: true })).toBeVisible({ timeout: 30_000 });
});

test('CAD and exports remain usable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.startsWith('webgl') || type === 'experimental-webgl') return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/'); await expect(page.getByText('Model ready.', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.locator('.design-export > summary').click();
  await expect(page.getByRole('heading', { name: '3D preview unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export STL' })).toBeEnabled();
});

test('independent 3MF reader preserves all 100 assembly placements at millimeter scale', async ({ page, context }) => {
  await openLegacyDesign(page);
  await page.locator('.settings-drawer > summary').click();
  const pending = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export 3MF', exact: true }).click();
  const path = await (await pending).path(); if (!path) throw new Error('Missing 3MF download');
  const reader = await context.newPage();
  try {
    await reader.goto('http://127.0.0.1:5273');
    const assembly = await reader.evaluate(async bytes => {
      const loaderPath = '/node_modules/three/examples/jsm/loaders/3MFLoader.js';
      const threePath = '/node_modules/three/build/three.module.js';
      const { ThreeMFLoader } = await import(/* @vite-ignore */ loaderPath);
      const { Box3 } = await import(/* @vite-ignore */ threePath);
      const object = new ThreeMFLoader().parse(new Uint8Array(bytes).buffer);
      const bounds = new Box3().setFromObject(object); let count = 0;
      object.traverse((child: { isMesh?: boolean }) => { if (child.isMesh) count++; });
      return { count, min: bounds.min.toArray(), max: bounds.max.toArray() };
    }, [...await readFile(path)]);
    expect(assembly).toEqual({ count: 100, min: [-248.75, -248.75, 0], max: [248.75, 248.75, 30] });
  } finally { await reader.close(); }
});

test('WS-1/4: the rendered model stays beside settings and responds to pan and fit', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/'); await expect(page.getByText('Model ready.', { exact: true })).toBeVisible({ timeout: 120_000 });
  await page.getByRole('button', { name: 'Fit view', exact: true }).click();
  const stage = await page.locator('.model-canvas').boundingBox();
  const drawer = await page.locator('.settings-drawer').boundingBox();
  if (!stage || !drawer) throw new Error('Missing preview bounds');
  // Inspect the composited image, not merely canvas existence or its hidden buffer.
  expect(stage.x).toBeGreaterThanOrEqual(drawer.x+drawer.width);
  const image = await page.screenshot({ clip:stage });
  await page.getByRole('button',{name:'Pan',exact:true}).click();
  const x=stage.x+stage.width/2,y=stage.y+stage.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y);await page.mouse.up();
  expect((await page.screenshot({clip:stage})).equals(image)).toBe(false);
  await page.getByRole('button',{name:'Fit view'}).click();
  expect((await page.screenshot({clip:stage})).equals(image)).toBe(true);
  const neutralPixels = await page.evaluate(async encoded => {
    const blob = await (await fetch(`data:image/png;base64,${encoded}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0); bitmap.close();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
      if (r > 80 && r < 230 && Math.abs(g - r) < 22 && Math.abs(b - r) < 22) count++;
    }
    return count;
  }, image.toString('base64'));
  expect(neutralPixels).toBeGreaterThan(1_000);
});
