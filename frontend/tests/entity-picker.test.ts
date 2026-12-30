import {expect,it} from 'vitest';
import {entityChoices,selectable,filterChoices,matchesEntity} from '../src/entity-picker';
import {typeName} from '../src/entity-types';
import type {Capability,Draft,Hass} from '../src/types';

const cap=(id:string,overrides:Partial<Capability>={}):Capability=>({entity_id:id,name:id,available:true,supported:true,...overrides});

it('limits filter options to eligible candidates and keeps unassigned entities in All',()=>{
  const pool=['light.one','switch.two','fan.disabled','cover.offline','future.new'].map(id=>cap(id));
  const hass={states:Object.fromEntries(pool.map(c=>[c.entity_id,{state:'off'}])),
    entities:{'light.one':{device_id:'panel'},'switch.two':{device_id:'panel',area_id:'desk'},'fan.disabled':{disabled_by:'user',area_id:'unused'}},
    devices:{panel:{area_id:'hall'}},areas:Object.fromEntries(['hall','desk','unused'].map(id=>[id,{area_id:id,name:id}]))} as unknown as Hass;
  hass.states['cover.offline'].state='unknown';
  const {domains,areas}=filterChoices(pool,hass);
  expect(domains).toEqual(['light','switch','future']);expect(areas.map(a=>a.name)).toEqual(['hall','desk']);
  const results=(domain:string,areaId:string)=>pool.filter(c=>selectable(c,hass)&&matchesEntity(c,hass,{domain,areaId})).map(c=>c.entity_id);
  expect(results('','hall')).toEqual(['light.one']);expect(results('light','desk')).toEqual([]);
  expect(results('switch','desk')).toEqual(['switch.two']);expect(results('','')).toContain('future.new');
  expect((['en','fr','de','es','nl'] as const).map(l=>typeName('light',l))).toEqual(['Lights','Éclairages','Lichter','Luces','Lampen']);
});

it('uses backend support and current draft membership, not all shared settings or a fixed domain list',()=>{
  const draft={section:{entities:[{entity_key:'first'}]},settings:{first:{entity_id:'light.one'},second:{entity_id:'select.scene'}}} as Draft;
  const caps=[cap('light.one'),cap('select.scene'),cap('sensor.read',{supported:false}),cap('switch.control',{supported:false}),cap('number.level')];
  expect(entityChoices(caps,draft).map(c=>c.entity_id)).toEqual(['select.scene','number.level']);
  draft.section.entities=[];
  expect(entityChoices(caps,draft).map(c=>c.entity_id)).toEqual(['light.one','select.scene','number.level']);
});

it('rejects cached-only, unsupported, missing and newly unavailable choices',()=>{
  const hass={states:{'light.one':{state:'on',attributes:{}}}} as unknown as Hass;
  expect(selectable(cap('light.one'),hass)).toBe(true);
  expect(selectable(undefined,hass)).toBe(false);
  expect(selectable(cap('light.missing'),hass)).toBe(false);
  expect(selectable(cap('light.one',{available:false}),hass)).toBe(false);
  expect(selectable(cap('light.one',{supported:false}),hass)).toBe(false);
  for(const state of ['unknown','unavailable']){
    hass.states['light.one'].state=state;
    expect(selectable(cap('light.one'),hass)).toBe(false);
  }
});
