import {test,expect} from '@playwright/test';
import {catalogue} from '../../src/tools/wall-art/model/catalogue.ts';
import {proposeUpgradeV6} from '../../src/tools/wall-art/model/migrate-v4.ts';
import {source,share} from '../../src/tools/wall-art/projects/document.ts';

test('WA-FRAME AC-4/7/9: correct a missing seat profile and export accepted tiles',async({page},info)=>{
  test.setTimeout(180000);
  const d=proposeUpgradeV6(catalogue[0]!.definition);
  const design=source({...d,parameters:{...d.parameters,width:100,height:100,baseThickness:10,plinthEnabled:true,points:[]}});
  await page.goto('/'+share(design));
  await expect(page).toHaveURL(/#design$/,{timeout:120000});
  await page.setViewportSize({width:320,height:640});
  if(!await page.locator('.settings-drawer[open]').count())await page.locator('.settings-drawer > summary').click();
  await page.locator('.design-advanced > summary').click();
  await page.getByText('Frame',{exact:true}).press('Enter');
  await page.getByLabel('Frame enabled').press('Space');
  const apply=page.getByRole('button',{name:'Apply frame'});
  await apply.click();
  await expect(page.getByText(/Enter measured hardware/).first()).toBeVisible();
  await page.getByLabel('Screw holes').uncheck();await apply.click();
  await expect(page.getByText('Accepted frame')).toBeVisible({timeout:120000});
  await page.getByLabel('Preview parts').selectOption('Frame only');
  await page.screenshot({path:info.outputPath('frame.png')});
  for(const name of ['Frame STEP','Frame STL','Frame 3MF','Fit coupon 3MF']){
    const download=page.waitForEvent('download');
    await page.getByRole('button',{name,exact:true}).click();
    await (await download).saveAs(info.outputPath(name.startsWith('Fit')?'coupon.3mf':name.toLowerCase().replace(' ','.')));
    await page.getByRole('button',{name:'Release download'}).click();
  }
});
