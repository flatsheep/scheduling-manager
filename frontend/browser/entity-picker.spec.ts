import {expect,test,type Page} from '@playwright/test';

// Exercise the public element contract, including cases that cannot be induced
// on demand on an installed HA dashboard (late registration and failed imports).
async function dashboard(page:Page,mode:'ready'|'lazy'|'failed'|'stalled'|'no-context'|'empty'){
  await page.addInitScript(mode=>{
    if(mode!=='no-context')document.addEventListener('context-request',(e:any)=>e.callback({}));
    const register=()=>customElements.define('ha-entity-picker',class extends HTMLElement{
      get includeEntities(){return (this as any)._ids;}
      set includeEntities(ids:string[]){(this as any)._ids=ids;}
      get value(){return this.dataset.value;}
      set value(id:string|undefined){this.dataset.value=id??'';}
    });
    if(mode==='ready'||mode==='no-context'||mode==='empty')register();
    else (window as any).loadCardHelpers=async()=>({createCardElement:()=>{
      customElements.define('hui-entities-card',class extends HTMLElement{
        static async getConfigElement(){
          if(mode==='failed')throw Error('Mock import failure');
          if(mode==='stalled')return new Promise(()=>{});
          setTimeout(register,30);
        }
      });
    }});
  },mode);
  await page.goto('/integration-fixture');
  await page.locator('.burger').first().waitFor();
  if(mode==='empty')await page.locator('scheduling-manager-card').evaluate((card:any)=>{
    const original=card.hass.callWS;
    card.hass.callWS=(msg:any)=>msg.type.endsWith('/capabilities')?Promise.resolve([]):original(msg);
  });
}

const writes=(page:Page)=>page.evaluate(()=>(window as any).mock.writes);
for(const [language,action,heading,areas,types] of [
  ['en','Add','Filter by','All areas','All types'],
  ['fr','Ajouter','Filtrer par','Toutes les pièces','Tous les types'],
  ['de','Hinzufügen','Filtern nach','Alle Bereiche','Alle Typen'],
  ['es','Añadir','Filtrar por','Todas las áreas','Todos los tipos'],
  ['nl','Toevoegen','Filteren op','Alle ruimtes','Alle typen'],
])test(`${language}: stacked filters and Add actions fit a narrow phone`,async({page})=>{
  await page.setViewportSize({width:320,height:640});await dashboard(page,'no-context');
  await page.locator('scheduling-manager-card').evaluate((el:any,lang)=>{
    (window as any).mock.language(lang);
    el.hass={...el.hass,areas:{study:{area_id:'study',name:'Study '.repeat(18)}},entities:{'light.hall':{area_id:'study'}}};
  },language);
  await page.locator('header > button').first().click();
  const name=page.locator('.popup-name').getByRole('textbox');
  await expect(name).toHaveAccessibleName(/\S/);
  const label=await name.evaluate((input:HTMLInputElement)=>{
    const caption=input.labels![0].querySelector('span')!;
    return {weight:Number(getComputedStyle(caption).fontWeight),gap:input.getBoundingClientRect().top-caption.getBoundingClientRect().bottom};
  });
  expect(label.weight).toBeGreaterThanOrEqual(700);expect(label.gap).toBeGreaterThanOrEqual(6);
  await name.fill('Room lighting');
  await page.locator('.popup-name').getByRole('button',{name:action,exact:true}).click();
  const dlg=popup(page),fields=dlg.locator('.entity-filters select');
  await expect(dlg.getByRole('group',{name:heading})).toBeVisible();
  await expect(fields.locator('option:checked')).toHaveText([areas,types]);
  const submit=dlg.getByRole('button',{name:action,exact:true});await expect(submit).toBeDisabled();
  await fields.first().selectOption('study');await fields.last().selectOption('light');
  await dlg.locator('.choices button').click();await expect(submit).toBeEnabled();
  const layout=await dlg.evaluate(el=>{
    const rects=Array.from(el.querySelectorAll('.entity-search input,.entity-filters select'),n=>n.getBoundingClientRect());
    return {overflow:el.scrollWidth-el.clientWidth,wide:Array.from(el.querySelectorAll('*')).filter(n=>n.clientWidth>el.clientWidth).map(n=>[n.tagName,n.clientWidth]),stacked:rects.every((r,i)=>Math.abs(el.clientWidth-32-r.width)<2&&(!i||r.top>=rects[i-1].bottom))};
  });
  expect(layout).toEqual({overflow:0,wide:[],stacked:true});await submit.click();
  await expect(page.locator('.editing .entity')).toHaveCount(1);expect(await writes(page)).toEqual([]);
});
for(const mode of ['ready','no-context'] as const)test(`${mode}: late areas, independent filters, stale selections and reset`,async({page})=>{
  await dashboard(page,mode);await page.locator('.burger').first().click();await add(page);
  const dlg=popup(page),area=dlg.getByLabel('Area',{exact:true}),type=dlg.getByLabel('Entity type',{exact:true});
  await expect(area).toBeDisabled();
  const card=page.locator('scheduling-manager-card');
  await card.evaluate((el:any)=>{el.hass={...el.hass,areas:{hall:{area_id:'hall',name:'Hall'},desk:{area_id:'desk',name:'Desk'}},devices:{panel:{area_id:'hall'}},entities:{'light.hall':{device_id:'panel'},'climate.office':{device_id:'panel',area_id:'desk'}}};});
  await area.selectOption('desk');
  const picker=dlg.locator('ha-entity-picker');
  if(mode==='ready'){
    await expect(picker).toHaveJSProperty('includeEntities',['climate.office']);
    await choose(page,'light.hall');await expect(dlg.locator('.save')).toBeDisabled();await choose(page,'climate.office');
  }else{
    await expect(dlg.locator('.choices button')).toHaveCount(1);await dlg.locator('.choices button').click();
  }
  const target=dlg.getByLabel('Target',{exact:true});await target.fill('23');await type.selectOption('climate');await expect(target).toHaveValue('23');
  await area.selectOption('hall');await expect(target).toHaveCount(0);await expect(dlg.getByRole('alert')).toContainText('Selection cleared');
  await expect(dlg.getByRole('status')).toContainText('No available');await expect(dlg.locator('ha-entity-picker,.choices button')).toHaveCount(0);
  await type.selectOption('light');
  if(mode==='ready')await choose(page,'light.hall');else await dlg.locator('.choices button').click();
  await card.evaluate((el:any)=>{el.hass.devices.panel.area_id='desk';el.hass=el.hass;});
  await expect(dlg.locator('.save')).toBeDisabled();await expect(dlg.getByLabel('Start state')).toHaveCount(0);
  await dlg.getByRole('button',{name:'Cancel'}).click();await add(page);
  await expect(area).toHaveValue('');await expect(type).toHaveValue('');expect(await writes(page)).toEqual([]);
});
const popup=(page:Page)=>page.locator('.popup-entities');
const add=(page:Page)=>page.locator('.editing .edit-actions .add').click();
async function choose(page:Page,value?:string){
  await popup(page).locator('ha-entity-picker').evaluate((el:any,id)=>{
    el.value=id;
    el.dispatchEvent(new CustomEvent('value-changed',{detail:{value:id},bubbles:true,composed:true}));
  },value);
}

test('cold helper load, clearing, changing target type and cancelling an existing schedule',async({page})=>{
  await dashboard(page,'lazy');
  const saved=await page.evaluate(()=>(window as any).mock.saved.model);
  await page.locator('.burger').first().click();await add(page);
  const dlg=popup(page),picker=dlg.locator('ha-entity-picker'),apply=dlg.locator('.save');
  await expect(dlg.getByRole('heading')).toBeFocused();await expect(apply).toBeDisabled();
  const ids=await picker.evaluate((el:any)=>el.includeEntities);
  expect(ids).not.toContain('climate.kitchen');expect(ids).not.toContain('sensor.readonly');
  expect(ids).toContain('climate.master');expect(ids).toContain('light.hall');
  for(const id of ['climate.kitchen','sensor.readonly','light.nonexistent']){
    await choose(page,id);await expect(apply).toBeDisabled();await expect(picker).toHaveJSProperty('value','');
  }
  await choose(page,'climate.office');await dlg.getByLabel('Target',{exact:true}).fill('23');
  await choose(page,'climate.office');await expect(dlg.getByLabel('Target',{exact:true})).toHaveValue('23');
  await choose(page);await expect(apply).toBeDisabled();await expect(dlg.getByRole('spinbutton')).toHaveCount(0);
  await choose(page,'number.level');await expect(dlg.getByLabel('Start state')).toHaveValue('20');
  await choose(page,'light.hall');await expect(dlg.getByRole('spinbutton')).toHaveCount(0);
  await dlg.getByLabel('Start state').selectOption('on');await apply.click();
  await expect(page.locator('.editing .entity')).toHaveCount(3);
  await add(page);expect(await picker.evaluate((el:any)=>el.includeEntities)).not.toContain('light.hall');
  await choose(page,'climate.office');await dlg.getByRole('button',{name:'Cancel'}).click();
  await expect(page.locator('.editing .entity')).toHaveCount(3);
  await page.locator('.editing .edit-bottom').getByRole('button',{name:'Cancel'}).click();
  await page.getByRole('button',{name:'Yes'}).click();
  expect(await writes(page)).toEqual([]);expect(await page.evaluate(()=>(window as any).mock.saved.model)).toEqual(saved);
});

test('new mobile draft: stale availability blocks Add, only outer Save writes the chosen member',async({page})=>{
  await page.setViewportSize({width:375,height:812});await dashboard(page,'ready');
  await page.getByRole('button',{name:'＋ Schedule'}).click();await page.getByLabel('Schedule name').fill('Hall');
  await page.getByRole('button',{name:'Add',exact:true}).click();
  const dlg=popup(page),apply=dlg.locator('.save');
  await choose(page,'light.hall');await dlg.getByLabel('Start state').selectOption('on');
  const state=(value:string)=>page.locator('scheduling-manager-card').evaluate((el:any,s)=>{
    el.hass.states['light.hall'].state=s;el.hass=el.hass;
  },value);
  await state('unavailable');await expect(apply).toBeDisabled();
  await expect(dlg.getByRole('status')).toHaveText('Unavailable');
  await state('off');await expect(dlg.getByLabel('Start state')).toHaveValue('on');
  await apply.click();expect(await writes(page)).toEqual([]);
  await page.getByRole('button',{name:'MON',exact:true}).click();
  await page.locator('.editing .save').click();const requests=await writes(page);
  expect(requests).toHaveLength(1);const [save]=requests;
  expect(save.type).toBe('scheduling_manager/save_section');expect(save.section.entities).toHaveLength(1);
  const [member]=save.section.entities;expect(member).toMatchObject({start_state:'on',end_state:'off'});
  expect(save.settings[member.entity_key].entity_id).toBe('light.hall');
});

async function create(page:Page){
  await page.getByRole('button',{name:'＋ Schedule'}).click();
  await page.getByLabel('Schedule name').fill('Downstairs heating');
  await page.locator('.popup-name .save').click();
}

for(const mode of ['ready','no-context'] as const)test(`${mode}: creation reveals the draft once and Cancel restores the editor`,async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await dashboard(page,mode);
  const card=page.locator('scheduling-manager-card');
  await card.evaluate((el:any,nested)=>{
    if(nested)el.parentElement.style.cssText='display:block;height:90vh;overflow:auto;scroll-behavior:smooth;padding-top:56px;box-sizing:border-box';
    el.style.setProperty('--header-height','56px');
    const mock=(window as any).mock;
    const rows=mock.saved.model.schedules;
    for(let i=0;i<15;i++)rows.push({...structuredClone(rows[0]),id:crypto.randomUUID(),name:`Routine ${i}`});
    mock.notify();
    el.hass.callService=(...args:any[])=>mock.writes.push(args);
  },mode==='ready');
  const group=page.locator('[data-category="none"] .category-heading');
  await page.locator('header .category-controls button').click();await expect(group).toHaveAttribute('aria-expanded','false');
  await create(page);
  const dlg=popup(page),button=page.locator('.editing .edit-actions .add');
  await expect(group).toHaveAttribute('aria-expanded','true');
  await expect(dlg.getByLabel('Entity type',{exact:true})).toHaveValue('');
  await expect(dlg.getByLabel('Area',{exact:true})).toHaveValue('');
  if(mode==='ready'){
    await expect(dlg.getByRole('heading')).toBeFocused();
    expect(await dlg.locator('ha-entity-picker').evaluate((el:any)=>el.includeEntities)).toContain('light.hall');
  }else await expect(dlg.getByLabel('Search entities')).toBeFocused();
  const geometry=()=>card.evaluate(el=>{
    const rect=(selector:string)=>el.shadowRoot!.querySelector(selector)!.getBoundingClientRect();
    const view=el.parentElement!;
    return {gap:rect('.editing').top-rect('header').bottom,bottom:Math.min(innerHeight,view.getBoundingClientRect().bottom)-rect('.editing .add').bottom,scroll:view.scrollTop+scrollY};
  });
  const before=await geometry();
  expect(before.scroll).toBeGreaterThan(500);expect(before.gap).toBeGreaterThanOrEqual(0);expect(before.bottom).toBeGreaterThanOrEqual(0);
  await dlg.getByRole('button',{name:'Cancel'}).click();await expect(button).toBeFocused();
  await expect(page.locator('.editing .name')).toHaveText('Downstairs heating');
  expect(await geometry()).toEqual(before);
  await add(page);await expect(dlg.getByLabel('Entity type',{exact:true})).toHaveValue('');
  await page.keyboard.press('Escape');await expect(button).toBeFocused();
  await page.evaluate(()=>{
    document.querySelector('hui-view')!.scrollTo({top:0,behavior:'instant'});window.scrollTo(0,0);(window as any).mock.notify();
  });
  await card.evaluate(async(el:any)=>{await el.updateComplete;await new Promise(requestAnimationFrame);});
  expect((await geometry()).scroll).toBe(0);await expect(dlg).toHaveCount(0);expect(await writes(page)).toEqual([]);
});

test('invalid name and Cancel leave the dashboard in place',async({page})=>{
  await dashboard(page,'ready');await page.getByRole('button',{name:'＋ Schedule'}).click();
  await page.getByLabel('Schedule name').fill('   ');await page.locator('.popup-name .save').click();
  await expect(page.locator('.popup-name [role=alert]')).toContainText('Enter a name');
  await page.locator('.popup-name').getByRole('button',{name:'Cancel'}).click();
  await expect(page.locator('.editing,.dialog')).toHaveCount(0);
  expect(await page.evaluate(()=>scrollY)).toBe(0);expect(await writes(page)).toEqual([]);
});

test('cancelled capability request cannot replace a reopened picker',async({page})=>{
  await dashboard(page,'ready');
  await page.locator('scheduling-manager-card').evaluate((el:any)=>{
    const call=el.hass.callWS;
    el.hass.callWS=(msg:any)=>{
      if(!msg.type.endsWith('/capabilities'))return call(msg);
      el.hass.callWS=call;
      return new Promise(resolve=>{(window as any).release=()=>resolve([]);});
    };
  });
  await create(page);const dlg=popup(page);
  await expect(dlg.getByRole('status')).toHaveText('Loading entities…');
  await expect(dlg.locator('ha-entity-picker,.choices')).toHaveCount(0);await expect(dlg.locator('.save')).toBeDisabled();
  await dlg.getByRole('button',{name:'Cancel'}).click();await add(page);await choose(page,'light.hall');
  await page.evaluate(()=>(window as any).release());
  await expect(dlg.getByLabel('Start state')).toBeVisible();expect(await writes(page)).toEqual([]);
});

test('new draft with no eligible entities stays editable',async({page})=>{
  await dashboard(page,'empty');await create(page);
  await expect(popup(page).getByRole('status')).toContainText('No more supported entities');
  await expect(popup(page).locator('ha-entity-picker')).toHaveCount(0);
  await page.keyboard.press('Escape');await expect(page.locator('.editing .edit-actions .add')).toBeFocused();
  expect(await writes(page)).toEqual([]);
});

test('no eligible entities never opens an unfiltered picker',async({page})=>{
  await dashboard(page,'empty');await page.locator('.burger').first().click();await add(page);
  const dlg=popup(page);await expect(dlg.getByRole('status')).toContainText('No more supported entities');
  await expect(dlg.locator('ha-entity-picker')).toHaveCount(0);await expect(dlg.locator('.save')).toBeDisabled();
  await page.keyboard.press('Escape');await expect(dlg).toHaveCount(0);expect(await writes(page)).toEqual([]);
});

for(const mode of ['failed','stalled','no-context'] as const)test(`${mode}: original searchable fallback stays functional`,async({page})=>{
  await dashboard(page,mode);await page.locator('.burger').first().click();await add(page);
  const dlg=popup(page);await dlg.getByRole('textbox',{name:'Search entities'}).fill('light.hall');
  await dlg.locator('.choices button').click();await expect(dlg.locator('.save')).toBeEnabled();
  await dlg.getByRole('button',{name:'Clear selection'}).click();await expect(dlg.locator('.save')).toBeDisabled();
  await dlg.locator('.choices button').click();await dlg.locator('.save').click();
  await expect(page.locator('.editing .entity')).toHaveCount(3);expect(await writes(page)).toEqual([]);
});
