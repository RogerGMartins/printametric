import {test,expect} from '@playwright/test';

test.use({locale:'it-IT',viewport:{width:320,height:640},forcedColors:'active'});
test('WA-SUPPORT AC-3: reject ambiguous printer clearance and preserve the draft across languages',async({page})=>{
  await page.goto('/');
  await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.getByText('Disposizione di stampa e montaggio',{exact:true}).press('Enter');
  const clearance=page.getByLabel(/Distanza fra elementi/);
  await clearance.fill('1,200');
  await expect(clearance).toHaveAttribute('aria-invalid','true');
  await clearance.fill('2,5');
  await expect(clearance).toHaveAttribute('aria-invalid','false');
  await page.getByLabel('Lingua',{exact:true}).selectOption('en');
  const english=page.getByLabel('Part clearance (mm)');
  await expect(english).toHaveValue('2,5');
  await english.fill('3.5');
  await expect(english).toHaveValue('3.5');
});
test('WA-SUPPORT AC-3/7: retain the selected contour and inspection settings across languages',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Strumenti di visualizzazione'})).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Strumenti di visualizzazione'}).press('Enter');
  await expect(page.getByRole('button',{name:'Vista frontale'})).toBeVisible();
  await page.getByLabel('Vista a reticolo').press('Space');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Pianta numerata'}).press('Enter');
  await page.getByLabel('Numero elemento',{exact:true}).fill('2');
  await expect(page.getByRole('img',{name:/Elemento 2, contorno/})).toBeVisible();
  await page.getByLabel('Lingua',{exact:true}).selectOption('en');
  await expect(page.getByRole('img',{name:/Part 2 enlarged/})).toBeVisible();
  await page.getByRole('button',{name:'3D',exact:true}).press('Enter');
  await page.getByRole('button',{name:'View tools'}).press('Enter');
  await expect(page.getByLabel('Wireframe')).toBeChecked();
});
test('WA-SUPPORT AC-1/3/4/7: keyboard, denied storage, reviewed copy and language retry',async({page},info)=>{
  await page.addInitScript(()=>{
    const save=Storage.prototype.setItem;
    let deny=true;
    Storage.prototype.setItem=function(key,value){
      if(key==='printametric.language'&&deny){deny=false;throw new Error('Denied');}
      save.call(this,key,value);
    };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:(s:string)=>{document.body.dataset.copy=s;}}});
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','it');
  await page.getByRole('button',{name:'Guida',exact:true}).press('Enter');
  const dialog=page.getByRole('dialog');
  await dialog.locator('summary').first().press('Enter');
  await expect(dialog.locator('details[open] p')).toBeVisible();
  await page.screenshot({path:info.outputPath('it-help.png')});
  await page.keyboard.press('Escape');
  await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  const width=page.locator('#wall-art-width');
  await width.fill('1,200');
  await width.press('Enter');
  await expect(page.locator('#wall-art-error')).toContainText('12,5');
  await page.getByLabel('Lingua',{exact:true}).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(width).toHaveValue('1,200');
  await expect(page.locator('#wall-art-error')).toContainText('12.5');
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('printametric.language'))).toBeNull();
  await page.getByText('Retry language storage').click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('printametric.language'))).toBe('en');
  await page.getByRole('button',{name:'About',exact:true}).press('Enter');
  await dialog.getByText('Support',{exact:true}).press('Enter');
  await expect(dialog.getByText('Copy reviewed summary')).toHaveCount(0);
  await dialog.getByText('Review diagnostics').press('Enter');
  const review=await dialog.getByText(/^Printametric · Generator/).innerText();
  expect(review).toMatch(/^Printametric · Generator (?:\d+|–) · Parts \d+ · Plates \d+$/);
  expect(await page.locator('body').getAttribute('data-copy')).toBeNull();
  await dialog.getByText('Copy reviewed summary').press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-copy',review);
});
