import {expect,test} from '@playwright/test';

test.use({timezoneId:'America/Los_Angeles'});

test('English → German → Auto French keeps London Monday while the browser is on Sunday',async({page})=>{
  await page.clock.setFixedTime(new Date('2027-03-28T23:15:00Z'));
  await page.goto('/?lang=fr');
  const cog=page.locator('.settings-cog');
  await expect(cog).toBeVisible();
  const before=await page.evaluate(()=>{
    const mock=(window as any).mock;
    // Give each day a different band, Sunday first, so neither browser time
    // nor falling back to the first sub-schedule can yield the right timeline.
    const section=mock.saved.model.schedules[0],sub=section.sub_schedules[0];
    section.sub_schedules=[
      {id:crypto.randomUUID(),days:[6],bands:[sub.bands[1]]},
      {id:sub.id,days:[0],bands:[sub.bands[0]]},
    ];
    mock.notify();
    const now=new Date();
    return {browserZone:Intl.DateTimeFormat().resolvedOptions().timeZone,
      browserDay:now.getDay(),browserHour:now.getHours(),haZone:mock.saved.timezone,model:mock.saved.model};
  });
  expect(before).toMatchObject({browserZone:'America/Los_Angeles',browserDay:0,browserHour:16,haZone:'Europe/London'});
  const monday=before.model.schedules[0].sub_schedules[1];
  const row=page.locator('section').first(),timeline=row.locator('hsm-timeline');
  const language=page.locator('.language select');
  for(const [choice,day,short] of [['en','Monday','MON'],['de','Montag','MO'],['auto','lundi','LUN']]){
    await cog.click();await language.selectOption(choice);
    await expect(language).toHaveValue(choice);
    await page.locator('.popup-global .save').click();
    await expect(page.locator('.day-box')).toHaveText(day);
    await expect(page.locator('.shared-time-label')).toHaveText('00:15');
    await expect(row.locator('.view-day.active')).toHaveText(short);
    await expect(row.locator('.view-day').first()).toHaveClass(/\bactive\b/);
    await expect(row.locator('.view-day').last()).toHaveClass(/\binactive\b/);
    await expect(timeline.locator('.marker text')).toHaveText(['02:00','05:20']);
    expect(await timeline.evaluate((el:any)=>el.sub)).toEqual(monday);
    expect(await page.evaluate(()=>(window as any).mock.saved.model)).toEqual(before.model);
    expect(await page.evaluate(()=>(window as any).mock.writes)).toEqual([]);
  }
});
