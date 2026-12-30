import {describe,expect,it} from 'vitest';
import {catalogue,english,format,Localizer,preference,resolveLanguage,type Language} from '../src/i18n';
import {awayUntilLabel,localDateTime} from '../src/away';
import {bandError,localClock} from '../src/draft';
import {categoryGroups,filterOptions} from '../src/categories';

describe('Visual Scheduler presentation',()=>{
  it('uses resolved HA language only in Auto and falls back to British English',()=>{
    for(const [input,result] of [['en-GB','en'],['fr-CA','fr'],['de-DE','de'],['es_MX','es'],['NL-nl','nl'],['ja','en'],['','en'],['constructor','en']]){
      expect(resolveLanguage('auto',input)).toBe(result);
      expect(resolveLanguage('es',input)).toBe('es');
    }
    expect(resolveLanguage('auto')).toBe('en');
    expect(preference('invalid')).toBe('auto');
    expect(english.locale).toBe('en-GB');
    expect(format(['Hello {name}'],'de',{name:'$& {day}'})).toBe('Hello $& {day}');
    expect(format(['Hello {name}',''],'fr')).toBe('Hello —');
  });

  it('keeps all five columns complete with identical placeholders',()=>{
    const placeholders=(s:string)=>s.match(/\{\w+\}/g)?.sort()??[];
    // Cognates, loan words, units and equal numeric formats are intentional.
    const shared=new Set(['ok','no','permanent','flexible','strict','filter','name','start','stop','open','hoursShort','minutesShort']);
    const copied=[];
    for(const [key,row] of Object.entries(catalogue)){
      expect(row,key).toHaveLength(5);
      for(const [i,text] of row.entries()){
        expect(text.trim(),key).toBeTruthy();
        expect(placeholders(text),key).toEqual(placeholders(row[0]));
        if(i&&text===row[0]&&!shared.has(key))copied.push(`${key}:${i}`);
      }
    }
    expect(copied).toEqual([]);
  });

  it('keeps names, custom options, free text and external errors verbatim',()=>{
    const de=new Localizer('de');
    expect(de.t('edit',{name:'Away {name} $&'})).toBe('Away {name} $& bearbeiten');
    expect(de.state('on','switch.table')).toBe('EIN');
    expect(de.state('on','input_text.note')).toBe('on');
    expect(de.state('closed','select.scene')).toBe('closed');
    expect(de.state('2026-07-06T10:00:30+00:00','datetime.reminder','Europe/London')).toContain('11:00:30');
    expect(de.state('2026-07-06T10:00:30','input_datetime.reminder','Europe/London')).toContain('10:00:30');
    expect(de.feedback('My custom message')).toBe('My custom message');
    const section={id:'a',name:'Away',category:'Unassigned',entities:[],sub_schedules:[]};
    expect(categoryGroups([section],{},undefined,de.t)[0].name).toBe('Unassigned');
    expect(filterOptions([section],{},de.t).categories[0].label).toBe('Unassigned');
    expect(filterOptions([{...section,category:null}],{},de.t).categories[0].label).toBe('Nicht zugewiesen');
  });

  it('localises plural forms, validation and the date, without changing the HA day or wall time',()=>{
    const instant=new Date('2026-07-05T23:30:00Z'),zone='Europe/London';
    const clock=localClock(zone,instant);
    expect(clock.day).toBe(0);expect(clock.minute).toBe(30);
    const pairs:Record<Language,string[]>={en:['1 active schedule','2 active schedules'],de:['1 aktiver Zeitplan','2 aktive Zeitpläne'],fr:['1 programme actif','2 programmes actifs'],es:['1 horario activo','2 horarios activos'],nl:['1 actief schema','2 actieve schema’s']};
    for(const lang of Object.keys(pairs) as Language[]){
      const l=new Localizer(lang);
      expect([1,2].map(n=>l.count('active',n))).toEqual(pairs[lang]);
      expect(awayUntilLabel(instant.toISOString(),zone,l.locale)).toContain('00:30');
      expect(localDateTime(zone,instant)).toBe('2026-07-06T00:30');
      const error=bandError({id:'x',bands:[],days:[0]},600,500,undefined,undefined,l.t);
      if(lang!=='en'){
        expect(error).not.toBe(english.t('invalidTime'));
        expect(l.feedback('band.disabled_until: away_until: Return time must be in the future','validation')).toBe(l.t('future'));
        expect(l.feedback('climate.hall: Entity unavailable; newest transition is pending')).toBe(l.t('pending'));
      }
    }
  });
});
