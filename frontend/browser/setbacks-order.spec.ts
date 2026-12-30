import {test,expect,type Page} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.clock.install({time:new Date('2026-07-06T10:00:00Z')});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Scheduling Manager',exact:true})).toBeVisible();
});
async function newSchedule(page:Page,name:string){
  await page.getByRole('button',{name:'＋ Schedule',exact:true}).click();
  await page.getByRole('textbox',{name:'Schedule name',exact:true}).fill(name);
  await page.getByRole('button',{name:'Add',exact:true}).click();
  await page.locator('.popup-entities').getByRole('button',{name:'Cancel'}).click();
}
async function selectEntity(page:Page,name:string){
  await page.getByRole('button',{name:'＋ Entity',exact:true}).click();
  await page.getByRole('textbox',{name:'Search entities',exact:true}).fill(name);
  await page.getByRole('dialog').getByRole('button',{name:new RegExp(name+' climate\\.')}).click();
}
async function finishSchedule(page:Page){
  await page.getByRole('button',{name:'MON',exact:true}).click();
  await page.getByRole('button',{name:'＋ Add time band',exact:true}).click();
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await page.getByRole('button',{name:'Save',exact:true}).click();
}
async function categoryRows(page:Page,name='Heating'){
  return page.getByRole('region',{name:`${name} schedules`,exact:true}).locator('section').evaluateAll(rows=>rows.map(row=>row.getAttribute('aria-label')));
}

test('new reused entities default to independent editable setbacks',async({page})=>{
  await newSchedule(page,'Independent Kitchen');
  await selectEntity(page,'Kitchen');
  await expect(page.getByRole('checkbox',{name:'Share setback across schedules',exact:true})).not.toBeChecked();
  await expect(page.getByRole('spinbutton',{name:'Setback',exact:true})).toBeEnabled();
  await page.getByRole('spinbutton',{name:'Setback',exact:true}).fill('12');
  await page.getByRole('button',{name:'Add',exact:true}).click();
  expect(await page.evaluate(()=>(window as any).mock.writes.length)).toBe(0);
  await finishSchedule(page);
  const saved=await page.evaluate(()=>{const m=(window as any).mock,s=m.saved.model.schedules.at(-1);return{member:s.entities[0],pool:m.saved.model.entity_settings[s.entities[0].entity_key].setback};});
  expect(saved.member).toMatchObject({setback_shared:false,setback:{value:12,unit:'°C'}});
  expect(saved.pool.value).toBe(13);
  await expect(page.locator('section[aria-label="Schedule 1"]').getByRole('button',{name:'Shared setback for Kitchen',exact:true})).toContainText('13');
});

test('opt-in adopts the shared pool, while opting out copies its current value',async({page})=>{
  await newSchedule(page,'Shared Kitchen');
  await selectEntity(page,'Kitchen');
  await page.getByRole('spinbutton',{name:'Setback',exact:true}).fill('10');
  await page.getByRole('checkbox',{name:'Share setback across schedules',exact:true}).check();
  await expect(page.getByRole('spinbutton',{name:'Shared setback',exact:true})).toHaveValue('13');
  await page.getByRole('spinbutton',{name:'Shared setback',exact:true}).fill('14');
  await page.getByRole('button',{name:'Add',exact:true}).click();
  await finishSchedule(page);
  await expect(page.locator('section[aria-label="Schedule 1"]').getByRole('button',{name:'Shared setback for Kitchen',exact:true})).toContainText('14');
  await page.getByRole('button',{name:'Edit Shared Kitchen',exact:true}).click();
  await page.locator('section.editing').getByRole('button',{name:'Shared setback for Kitchen',exact:true}).click();
  await page.getByRole('checkbox',{name:'Share setback across schedules',exact:true}).uncheck();
  await expect(page.getByRole('spinbutton',{name:'Setback',exact:true})).toHaveValue('14');
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  expect(await page.evaluate(()=>(window as any).mock.saved.model.schedules.at(-1).entities[0])).toMatchObject({setback_shared:false,setback:{value:14}});
});

test('first sharing participant seeds from its local value, not an unused old pool',async({page})=>{
  await page.evaluate(()=>{const m=(window as any).mock,key=m.saved.model.schedules[0].entities[0].entity_key;for(const s of m.saved.model.schedules)for(const member of s.entities)if(member.entity_key===key){member.setback_shared=false;member.setback={value:s.name==='Schedule 1'?10:15,unit:'°C'};}m.notify();});
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  await page.locator('section.editing').getByRole('button',{name:'Setback for Kitchen',exact:true}).click();
  await page.getByRole('checkbox',{name:'Share setback across schedules',exact:true}).check();
  await expect(page.getByRole('spinbutton',{name:'Shared setback',exact:true})).toHaveValue('10');
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.locator('section[aria-label="Schedule 2"]').getByRole('button',{name:'Setback for Kitchen',exact:true})).toContainText('15');
});

test('independent edits and failed saves retain draft isolation',async({page})=>{
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  await page.locator('section.editing').getByRole('button',{name:'Shared setback for Kitchen',exact:true}).click();
  await page.getByRole('checkbox',{name:'Share setback across schedules',exact:true}).uncheck();
  await page.getByRole('spinbutton',{name:'Setback',exact:true}).fill('10');
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await expect(page.locator('section[aria-label="Schedule 2"]').getByRole('button',{name:'Shared setback for Kitchen',exact:true})).toContainText('13');
  await page.evaluate(()=>{(window as any).mock.fail=true;});
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Mock storage failure');
  expect(await page.evaluate(()=>(window as any).mock.saved.model.schedules[0].entities[0].setback_shared)).toBe(true);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Yes',exact:true}).click();
  await expect(page.locator('section[aria-label="Schedule 1"]').getByRole('button',{name:'Shared setback for Kitchen',exact:true})).toContainText('13');
});

test('category arrows preview, cancel and persist display order without moving execution arrays',async({page})=>{
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.model.schedules.forEach((s:any,i:number)=>{s.category=i===2?'Lights':'Heating';s.display_order=i===2?0:i;});m.notify();});
  await expect(page.getByRole('button',{name:'Move schedule up',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  await expect(page.getByRole('button',{name:'Move schedule up',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Move schedule down',exact:true}).click();
  expect(await categoryRows(page)).toEqual(['Schedule 2','Schedule 1']);
  expect(await categoryRows(page,'Lights')).toEqual(['Schedule 3']);
  await expect(page.getByRole('button',{name:'Move schedule down',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>(window as any).mock.writes.length)).toBe(0);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Yes',exact:true}).click();
  expect(await categoryRows(page)).toEqual(['Schedule 1','Schedule 2']);
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  await page.getByRole('button',{name:'Move schedule down',exact:true}).click();
  await page.evaluate(()=>{(window as any).mock.fail=true;});
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Mock storage failure');
  expect(await categoryRows(page)).toEqual(['Schedule 2','Schedule 1']);
  await page.evaluate(()=>{(window as any).mock.fail=false;});
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await page.evaluate(async()=>{const card=document.querySelector('scheduling-manager-card') as any;await card.load();});
  expect(await categoryRows(page)).toEqual(['Schedule 2','Schedule 1']);
  expect(await page.evaluate(()=>(window as any).mock.saved.model.schedules.map((s:any)=>s.name))).toEqual(['Schedule 1','Schedule 2','Schedule 3']);
});

test('new schedules can be positioned within their category before the first Save',async({page})=>{
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.model.schedules.forEach((s:any,i:number)=>{s.category='Heating';s.display_order=i;});m.notify();});
  await newSchedule(page,'New Routine');
  await page.getByRole('button',{name:'Assign category',exact:true}).click();
  await page.getByRole('combobox',{name:'Category',exact:true}).selectOption('category:Heating');
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await page.getByRole('button',{name:'Move schedule up',exact:true}).click();
  await page.getByRole('button',{name:'Move schedule up',exact:true}).click();
  expect(await categoryRows(page)).toEqual(['Schedule 1','New Routine','Schedule 2','Schedule 3']);
  await selectEntity(page,'Office');
  await page.getByRole('button',{name:'Add',exact:true}).click();
  await finishSchedule(page);
  expect(await categoryRows(page)).toEqual(['Schedule 1','New Routine','Schedule 2','Schedule 3']);
  expect(await page.evaluate(()=>(window as any).mock.saved.model.schedules.at(-1).name)).toBe('New Routine');
});

test('filtered categories retain the full saved order when moving rows',async({page})=>{
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.model.schedules.forEach((s:any,i:number)=>{s.category='Heating';s.display_order=i;});m.notify();const card=document.querySelector('scheduling-manager-card') as any;card.filters={categories:null,areas:['area:kitchen'],floors:null,activity:null};});
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  await page.getByRole('button',{name:'Move schedule down',exact:true}).click();
  await page.getByRole('button',{name:'Move schedule down',exact:true}).click();
  await expect(page.getByRole('button',{name:'Move schedule down',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await page.getByRole('button',{name:'Clear schedule filters',exact:true}).click();
  expect(await categoryRows(page)).toEqual(['Schedule 2','Schedule 3','Schedule 1']);
});

test('move arrows sit at the editor right edge aligned with its title on desktop and phone',async({page})=>{
  await page.getByRole('button',{name:'Edit Schedule 1',exact:true}).click();
  for(const width of [1400,390]){
    await page.setViewportSize({width,height:900});
    const editor=await page.locator('section.editing').boundingBox(),title=await page.locator('section.editing .section-meta .name').boundingBox();
    const controls=await page.getByRole('group',{name:'Schedule order',exact:true}).boundingBox();
    expect(Math.abs(editor!.x+editor!.width-controls!.x-controls!.width-8)).toBeLessThan(3);
    expect(Math.abs(title!.y+title!.height/2-controls!.y-controls!.height/2)).toBeLessThan(6);
    expect(controls!.x).toBeGreaterThan(title!.x+title!.width);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
