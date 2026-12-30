import {test,expect,type Locator,type Page} from '@playwright/test';

const locales=[
  ['en-GB','Monday','Language','Settings','Schedule settings','Time band','Recovery','Recurring','One-off','Away'],
  ['fr-CA','lundi','Langue','Paramètres','Paramètres du programme','Plage horaire','Rattrapage','Récurrente','Ponctuelle','Absence'],
  ['de-DE','Montag','Sprache','Einstellungen','Zeitplaneinstellungen','Zeitfenster','Verpasste Aktionen nachholen','Wiederkehrend','Einmalig','Abwesenheit'],
  ['es-MX','lunes','Idioma','Ajustes','Ajustes del horario','Franja horaria','Recuperación','Recurrente','Una sola vez','Ausente'],
  ['nl-NL','maandag','Taal','Instellingen','Schema-instellingen','Tijdvak','Gemiste acties inhalen','Terugkerend','Eenmalig','Afwezig'],
] as const;

async function open(page:Page,lang='en-GB',user='alice'){
  await page.goto(`/integration-fixture?lang=${lang}&user=${user}`);
  await expect(page.locator('.settings-cog')).toBeVisible();
}
const saved=(page:Page)=>page.evaluate(()=>(window as any).mock.saved.model);
const writes=(page:Page)=>page.evaluate(()=>(window as any).mock.writes);
const select=(page:Page)=>page.locator('.language select');
const cog=(page:Page)=>page.locator('.settings-cog');
const edit=(page:Page)=>page.locator('section .burger').first().click();
const dialog=(page:Page)=>page.getByRole('dialog');
async function fits(root:Locator){
  const issues=await root.evaluate(node=>{
    const r=node.getBoundingClientRect(), modal=node.getAttribute('role')==='dialog';
    const failures:string[]=[];
    if(r.left<0||r.right>innerWidth+1||r.width>innerWidth||node.scrollWidth>node.clientWidth+1||document.documentElement.scrollWidth>innerWidth)failures.push('horizontal overflow');
    if(modal&&(r.top<0||r.bottom>innerHeight+1))failures.push('outside viewport');
    for(const control of node.querySelectorAll('button,legend,label,.policy small,select')){
      const box=control.getBoundingClientRect();
      if(box.width&&(box.left<r.left-1||box.right>r.right+1||control.scrollWidth>control.clientWidth+1))failures.push(control.outerHTML.slice(0,120));
    }
    return failures;
  });
  expect(issues).toEqual([]);
  await expect(root).not.toContainText(/undefined|\{(?:day|name|count|time)\}/);
}

test.beforeEach(async({page})=>{await page.clock.install({time:new Date('2026-07-06T10:00:00Z')});});

const editorLabels=[
  ['en-GB','Add entity','Away included','Away excluded','Manual Activation','360m','Schedule settings'],
  ['fr-CA','Ajouter une entité','Absence prise en compte','Absence ignorée','Activation manuelle','360 min','Paramètres du programme'],
  ['de-DE','Entität hinzufügen','Bei Abwesenheit pausieren','Abwesenheit ignorieren','Manuelle Aktivierung','360 Min.','Zeitplaneinstellungen'],
  ['es-MX','Añadir entidad','Pausar en modo ausente','Ignorar modo ausente','Activación manual','360 min','Ajustes del horario'],
  ['nl-NL','Entiteit toevoegen','Pauze bij afwezigheid','Afwezigheid negeren','Handmatig activeren','360 min','Schema-instellingen'],
] as const;

for(const [lang,add,included,excluded,manual,duration,settings] of editorLabels){
  test(`${lang}: compact schedule actions retain their meaning at the longest duration`,async({page})=>{
    await open(page,lang);
    await page.evaluate(()=>{const m=(window as any).mock;Object.assign(m.saved.model.schedules[0],{activate_now:360,category:'Heating'});m.notify();});
    const before=await saved(page);
    await edit(page);
    const footer=page.locator('.editing .edit-footer');
    const actions=footer.locator('.edit-actions button');
    const entity=actions.nth(0),away=actions.nth(1),activation=actions.nth(2),sliders=actions.nth(3);
    await expect(entity).toHaveAttribute('title',add);
    await expect(activation).toHaveAccessibleName(`${manual} (${duration})`);
    await expect(activation).toHaveAttribute('title',`${manual} (${duration})`);
    await expect(activation).toContainText(duration);
    await expect(sliders).toHaveAccessibleName(settings);
    await expect(sliders).toHaveAttribute('title',settings);
    for(const width of [1440,768,430,375,320]){
      await page.setViewportSize({width,height:1000});
      for(const tooltip of [included,excluded]){
        await expect(away).toHaveAttribute('title',tooltip);
        await expect(away).toHaveAttribute('aria-pressed',String(tooltip===included));
        await fits(footer);
        const boxes=await actions.evaluateAll(nodes=>nodes.map(node=>{
          const range=document.createRange();range.selectNodeContents(node);
          const r=node.getBoundingClientRect(),text=range.getBoundingClientRect();
          return {top:r.top,width:r.width,height:r.height,extra:r.width-text.width,textHeight:text.height};
        }));
        expect(boxes[3].width).toBe(36);
        expect(boxes.every(b=>b.height>=(width>850?36:40))).toBe(true);
        // Labels occupy one line and have only padding/borders around them,
        // even when a tablet offers hundreds of spare pixels.
        for(const box of boxes.slice(0,3)){
          expect(box.extra).toBeLessThanOrEqual(18);
          expect(box.textHeight).toBeLessThan(20);
        }
        expect(new Set(boxes.map(b=>b.top)).size,`${lang}, ${width}, ${tooltip}`).toBe(1);
        await away.click();
      }
    }
    // A genuinely constrained panel should move the last pair to a new row.
    await footer.evaluate(el=>el.style.maxWidth='230px');
    await fits(footer);
    expect((await activation.boundingBox())!.y).toBeGreaterThan((await away.boundingBox())!.y);
    expect((await sliders.boundingBox())!.y).toBe((await activation.boundingBox())!.y);
    await entity.click();await expect(dialog(page).getByRole('heading')).toHaveText(add);await page.keyboard.press('Escape');
    await activation.click();await expect(dialog(page)).toHaveAccessibleName(manual);
    await expect(dialog(page).getByRole('combobox')).toHaveValue('360');await page.keyboard.press('Escape');
    await sliders.click();await expect(dialog(page)).toHaveAccessibleName(settings);await page.keyboard.press('Escape');
    expect(await writes(page)).toEqual([]);expect(await saved(page)).toEqual(before);
  });
}

for(const [language,day,languageLabel,settings,schedule,band,recovery,recurring,once,away] of locales){
  for(const [width,height] of [[320,568],[768,1024],[1440,1100]]){
    test(`${language} at ${width}: header, global, schedule, time band and solar layout`,async({page})=>{
      await page.setViewportSize({width,height});await open(page,language);
      const before=await saved(page),modal=dialog(page);
      await expect(page.locator('.day-box')).toHaveText(day);
      await expect(page.locator('.away-control button').first()).toHaveText(away);
      await fits(page.locator('ha-card'));
      const shot=async(view:string)=>page.screenshot({path:`../artifacts/i18n-${language}-${width}-${view}.png`});
      const globalName={'en-GB':'Global settings','fr-CA':'Paramètres généraux','de-DE':'Globale Einstellungen','es-MX':'Ajustes generales','nl-NL':'Algemene instellingen'}[language];
      await expect(cog(page).locator('ha-icon[aria-hidden=true]')).toHaveAttribute('icon','mdi:cog');
      await expect(cog(page)).toHaveAccessibleName(globalName);
      await expect(cog(page)).toHaveAttribute('title',globalName);
      await cog(page).click();await expect(modal).toHaveAccessibleName(settings);
      await expect(select(page)).toHaveAccessibleName(languageLabel);await expect(select(page)).toHaveValue('auto');
      await expect(modal.locator('.policy legend').last()).toHaveText(recovery);
      await fits(modal);await shot('global');await page.keyboard.press('Escape');
      const editName={'en-GB':'Edit Schedule 1','fr-CA':'Modifier Schedule 1','de-DE':'Schedule 1 bearbeiten','es-MX':'Editar Schedule 1','nl-NL':'Schedule 1 bewerken'}[language];
      const pencil=page.getByRole('button',{name:editName,exact:true});
      await expect(pencil).toHaveAttribute('title',editName);
      await expect(pencil.locator('ha-icon[aria-hidden=true]')).toHaveAttribute('icon','mdi:pencil');
      await pencil.press('Enter');await fits(page.locator('section.editing'));
      const sliders=page.getByRole('button',{name:schedule,exact:true});
      await expect(sliders).toHaveAttribute('title',schedule);
      await expect(sliders).toHaveText('');
      await expect(sliders.locator('ha-icon[aria-hidden=true]')).toHaveAttribute('icon','mdi:tune');
      const size=(button:Locator)=>button.evaluate(el=>[el.clientWidth,el.clientHeight,getComputedStyle(el).getPropertyValue('--mdc-icon-size')]);
      expect(await size(sliders)).toEqual(await size(cog(page)));
      await sliders.click();
      await expect(modal).toHaveAccessibleName(schedule);
      await expect(modal.getByRole('radio')).toHaveCount(6);
      await fits(modal);await shot('schedule');await page.keyboard.press('Escape');
      await expect(sliders).toBeFocused();
      await page.locator('.editing .add-band').click();
      await expect(modal).toHaveAccessibleName(band);
      await expect(modal.getByRole('radio',{name:recurring,exact:true})).toBeChecked();
      await fits(modal);await shot('band');
      await modal.getByRole('radio',{name:once,exact:true}).check();
      await modal.locator('.band-endpoint input[type=checkbox]').first().check();
      await fits(modal);
      await modal.locator('.save').scrollIntoViewIfNeeded();await expect(modal.locator('.save')).toBeInViewport();
      await shot('recurrence');await page.keyboard.press('Escape');
      expect(await saved(page)).toEqual(before);expect(await writes(page)).toEqual([]);
    });
  }
}

test('switch immediately, persist across reload, isolate users and restore Auto on the same connection',async({page})=>{
  await open(page,'xx-XX');await expect(page.locator('.day-box')).toHaveText('Monday');
  const model=await saved(page);
  await cog(page).click();
  await expect(select(page).locator('option')).toHaveText(['Auto','English','Français','Deutsch','Español','Nederlands']);
  await select(page).selectOption('fr');
  await expect(dialog(page)).toHaveAccessibleName('Paramètres');
  await expect(page.locator('.day-box')).toHaveText('lundi');
  await dialog(page).locator('.save').click();expect(await writes(page)).toEqual([]);
  expect(await saved(page)).toEqual(model);
  await page.reload();await expect(page.locator('.day-box')).toHaveText('lundi');
  await page.evaluate(()=>(window as any).mock.changeUser('bob','de-DE'));
  await expect(page.locator('.day-box')).toHaveText('Montag');await cog(page).click();
  await expect(select(page)).toHaveValue('auto');await select(page).selectOption('es');
  await expect(dialog(page)).toHaveAccessibleName('Ajustes');
  await page.evaluate(()=>(window as any).mock.changeUser('alice','nl-NL'));
  await expect(dialog(page)).toHaveCount(0);await expect(page.locator('.day-box')).toHaveText('lundi');
  await cog(page).click();await select(page).selectOption('auto');
  await expect(dialog(page)).toHaveAccessibleName('Instellingen');
  await page.evaluate(()=>(window as any).mock.language('de-AT'));
  await expect(dialog(page)).toHaveAccessibleName('Einstellungen');
  await page.reload();await expect(page.locator('.day-box')).toHaveText('Monday');
  await open(page,'en','bob');await expect(page.locator('.day-box')).toHaveText('lunes');
});

test('regular user can select language but cannot edit policy or schedule',async({page})=>{
  await open(page);
  await page.evaluate(()=>{const m=(window as any).mock;m.saved.editable=false;m.notify();});
  await cog(page).click();await select(page).selectOption('nl');
  await expect(dialog(page).getByRole('radio')).toHaveCount(0);
  await dialog(page).getByRole('button',{name:'Klaar'}).click();
  await expect(page.locator('.burger').first()).toBeDisabled();
  await expect(page.getByRole('button',{name:'Afwezig',exact:true})).toBeDisabled();
  expect(await writes(page)).toEqual([]);
});

test('language syncs to a second tab and an open editor without changing its draft or translating names',async({page,context})=>{
  await open(page);const other=await context.newPage();await open(other);
  await page.evaluate(()=>{const m=(window as any).mock,s=m.saved.model.schedules[0];
    s.name='Away';s.category='Unassigned';s.sub_schedules[0].name='Disabled';m.notify();});
  await edit(page);await page.locator('.editing .add-band').click();
  const modal=dialog(page);
  await modal.getByRole('radio',{name:'Strict',exact:true}).check();
  await modal.locator('.save').click();await expect(modal.getByRole('alert')).toHaveText('Time bands cannot overlap.');
  await cog(other).click();await select(other).selectOption('de');
  await expect(modal).toHaveAccessibleName('Zeitfenster');
  await expect(modal.getByRole('alert')).toHaveText('Zeitfenster dürfen sich nicht überschneiden.');
  await expect(modal.getByRole('radio',{name:'Strikt'})).toBeChecked();
  await expect(page.locator('.editing .name')).toHaveText('Away');
  await expect(page.locator('.editing .sub-name input')).toHaveValue('Disabled');
  await expect(page.locator('.editing .category-watermark')).toHaveText('Unassigned');
  await expect(page.locator('.editing .marker').first()).toHaveAccessibleName(/Start des Sollwerts/);
  await expect(page.locator('.editing .entity').first()).toContainText('Kitchen');
  await modal.locator('.fixed-time select').first().selectOption('17');
  await modal.locator('.fixed-time select').nth(2).selectOption('18');
  await modal.locator('.fixed-time select').nth(3).selectOption('00');
  await modal.locator('.save').click();await page.locator('.editing .save').click();
  const [request]=await writes(page);expect(request.type).toBe('scheduling_manager/save_section');
  expect(request.section.sub_schedules[0].bands[2]).toMatchObject({start_minute:1020,end_minute:1080,enforcement:'strict',recovery:'inherit'});
  expect(request.section.name).toBe('Away');expect(request.section.category).toBe('Unassigned');
  expect(JSON.stringify(request)).not.toContain('language');expect(await writes(other)).toEqual([]);
});

test('live language changes reach filters, Away, activation and connection feedback',async({page})=>{
  await open(page,'de-CH');
  await page.locator('.filter-controls button').click();
  await expect(dialog(page).locator('legend')).toHaveText(['Kategorien','Bereiche','Etagen','Derzeit aktiv']);
  await page.evaluate(()=>(window as any).mock.language('es-ES'));
  await expect(dialog(page).locator('legend')).toHaveText(['Categorías','Áreas','Plantas','En ejecución']);
  await page.keyboard.press('Escape');await page.locator('.away-control button').first().click();
  await expect(dialog(page)).toHaveAccessibleName('Modo ausente');
  await page.evaluate(()=>(window as any).mock.language('fr'));
  await expect(dialog(page)).toHaveAccessibleName('Mode absence');await page.keyboard.press('Escape');
  await edit(page);await page.locator('.editing .edit-actions button').nth(2).click();
  await expect(dialog(page)).toHaveAccessibleName('Activation manuelle');
  await page.evaluate(()=>(window as any).mock.language('nl'));
  await expect(dialog(page)).toHaveAccessibleName('Handmatig activeren');
  expect(await writes(page)).toEqual([]);
  await page.goto('/?starting&lang=fr-CA');
  await expect(page.getByRole('status')).toContainText('Nouvelle tentative automatique');
  await expect(page.locator('ha-card')).toContainText('Chargement');
});

test('blocked storage is session-only and leaves the selector usable',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  await open(page);await cog(page).click();await select(page).selectOption('de');
  await expect(dialog(page)).toHaveAccessibleName('Einstellungen');
  await expect(dialog(page).getByRole('status')).toContainText('Sitzung');
  await page.reload();await expect(page.locator('.day-box')).toHaveText('Monday');
});
