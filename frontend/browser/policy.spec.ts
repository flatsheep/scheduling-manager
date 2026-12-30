import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.clock.install({time:new Date('2026-07-06T10:00:00Z')});
  await page.goto('/integration-fixture');
});

for(const width of [320,768,1440])test(`policy editors fit ${width}px and preserve the draft boundary`,async({page})=>{
  await page.setViewportSize({width,height:width===320?568:960});
  const cog=page.getByRole('button',{name:'Global settings'}), dialog=page.getByRole('dialog');
  const fit=async()=>expect(await dialog.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;
  })).toBe(true);
  const radio=(name:string)=>dialog.getByRole('radio',{name,exact:true});
  const action=(name:string)=>dialog.getByRole('button',{name,exact:true}).click();
  await cog.click();await fit();
  const button=(await cog.boundingBox())!;
  expect((await dialog.boundingBox())!.y).toBeGreaterThanOrEqual(button.y+button.height);
  const language=dialog.getByRole('combobox',{name:'Language'});
  await expect(language).not.toBeFocused();
  await page.keyboard.press('Tab');await expect(language).toBeFocused();
  await expect(radio('Flexible')).toBeChecked();await expect(radio('Enabled')).toBeChecked();
  await expect(radio('Inherit')).toHaveCount(0);
  await radio('Strict').check();await page.keyboard.press('Escape');await expect(cog).toBeFocused();
  await cog.click();await expect(radio('Flexible')).toBeChecked();
  await radio('Strict').check();await radio('Disabled').check();await action('Save');
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  const settings=page.getByRole('button',{name:'Schedule settings'});
  await settings.press('Enter');await fit();
  await expect(settings).toHaveAttribute('aria-expanded','true');
  await expect(dialog.locator('input[name=enforcement]:checked')).toBeFocused();
  await expect(dialog.locator('input[value=inherit]:checked')).toHaveCount(2);
  await radio('Flexible').check();await action('Cancel');await expect(settings).toBeFocused();
  await settings.press('Space');
  await expect(dialog.locator('input[value=inherit]:checked')).toHaveCount(2);
  await radio('Enabled').check();await action('Apply');
  await expect(settings).toBeFocused();await expect(settings).toHaveAttribute('aria-expanded','false');
  await page.locator('.editing hsm-timeline .marker').first().press('Enter');await fit();
  expect((await dialog.boundingBox())!.width).toBeGreaterThanOrEqual(Math.min(width-24,800));
  await radio('Flexible').check();await action('Apply');
  expect(await page.evaluate(()=>(window as any).mock.writes.length)).toBe(1);
  await page.locator('.editing .save').click();
  const model=await page.evaluate(()=>(window as any).mock.saved.model);
  expect(model).toMatchObject({enforcement:'strict',recovery:'disabled'});
  expect(model.schedules[0]).toMatchObject({enforcement:'inherit',recovery:'enabled'});
  expect(model.schedules[0].sub_schedules[0].bands[0]).toMatchObject({enforcement:'flexible',recovery:'inherit'});
});

test.describe('touch settings',()=>{
  test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  test('schedule sliders open by touch and return focus to the editor',async({page})=>{
    await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).tap();
    const settings=page.getByRole('button',{name:'Schedule settings',exact:true});
    await settings.tap();
    const dialog=page.getByRole('dialog',{name:'Schedule settings'});
    await expect(dialog.getByRole('combobox')).toHaveCount(0);
    await dialog.getByRole('radio',{name:'Strict'}).tap();
    await dialog.getByRole('button',{name:'Apply'}).tap();
    await expect(settings).toBeFocused();
    await settings.tap();await expect(dialog.getByRole('radio',{name:'Strict'})).toBeChecked();
    await page.keyboard.press('Escape');await expect(settings).toBeFocused();
    expect(await page.evaluate(()=>(window as any).mock.writes)).toEqual([]);
  });
  test('tapping the cog never focuses the language picker during opening',async({page})=>{
    const cog=page.locator('.settings-cog'),dialog=page.getByRole('dialog');
    await cog.evaluate(button=>{
      button.getRootNode().addEventListener('focusin',event=>{
        if(event.target instanceof HTMLSelectElement)button.setAttribute('data-picker-focused','yes');
      });
    });
    await cog.tap();
    await expect(dialog.getByRole('heading')).toBeFocused();
    await expect(cog).not.toHaveAttribute('data-picker-focused','yes');
    await page.keyboard.press('Shift+Tab');await expect(dialog.locator('.save')).toBeFocused();
    await page.keyboard.press('Escape');await expect(cog).toBeFocused();
  });
});

test('cancelling a currently active Strict draft sends no Save',async({page})=>{
  await page.clock.setSystemTime(new Date('2026-12-28T19:19:44Z'));
  await page.reload();
  const button=(name:string)=>page.getByRole('button',{name,exact:true}).click();
  await page.locator('.settings-cog').waitFor();
  const before=await page.evaluate(()=>(window as any).mock.saved.model);
  await button('＋ Schedule');await page.getByLabel('Schedule name').fill('Test');await button('Add');
  await page.getByRole('button',{name:/Hall Light light.hall/}).click();
  await page.getByLabel('Start state',{exact:true}).selectOption('on');await button('Add');
  await button('MON');await button('Schedule settings');
  await page.getByRole('radio',{name:'Strict',exact:true}).check();await button('Apply');
  await button('＋ Add time band');
  await page.getByLabel('Stop hour',{exact:true}).selectOption('21');
  await page.getByLabel('Start hour',{exact:true}).selectOption('18');await button('Apply');
  await expect(page.locator('section.editing .save')).toBeEnabled();
  await button('Cancel');await button('Yes');
  await expect(page.locator('section.editing')).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).mock.writes)).toEqual([]);
  expect(await page.evaluate(()=>(window as any).mock.saved.model)).toEqual(before);
});

test('subscribed changes cannot be overwritten by an older global draft',async({page})=>{
  const cog=page.getByRole('button',{name:'Global settings'});
  await cog.click();await page.getByRole('radio',{name:'Strict'}).check();
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.model.recovery='disabled';m.saved.model.revision++;m.notify();});
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Conflict');
  await expect(page.getByRole('radio',{name:'Strict'})).toBeChecked();
  await page.getByRole('button',{name:'Cancel'}).click();await cog.click();
  await expect(page.getByRole('radio',{name:'Disabled'})).toBeChecked();
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.editable=false;m.notify();});
  await expect(cog).toBeEnabled();await cog.click();
  await expect(page.getByRole('combobox',{name:'Language'})).toBeEnabled();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Save',exact:true})).toHaveCount(0);
});
