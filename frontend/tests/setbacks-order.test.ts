import {expect,it} from 'vitest';
import {categoryGroups} from '../src/categories';
import {begin,draftError} from '../src/draft';
import {setbackFor} from '../src/setbacks';
import type {Model,Section} from '../src/types';

const section=(id:string,category:string,display_order:number):Section=>({id,name:id,category,display_order,entities:[],sub_schedules:[]});
it('resolves independent and opted-in values without linking local objects',()=>{
  const local={entity_key:'key',setback:{value:10,unit:'°C'},setback_shared:false},setting={entity_id:'climate.test',setback:{value:13,unit:'°C'}};
  expect(setbackFor(local,setting)?.value).toBe(10);
  expect(setbackFor({...local,setback_shared:true},setting)?.value).toBe(13);
  expect(setbackFor({entity_key:'legacy'},setting)?.value).toBe(13);
});
it('orders within categories and previews a move without altering execution arrays or ranks',()=>{
  const rows=[section('a','Heating',0),section('b','Lighting',0),section('c','Heating',1)];
  const groups=categoryGroups(rows,{a:true,c:false},{id:'c',position:0});
  expect(groups.map(group=>[group.name,group.sections.map(row=>row.id)])).toEqual([['Heating',['c','a']],['Lighting',['b']]]);
  expect(rows.map(row=>[row.id,row.display_order])).toEqual([['a',0],['b',0],['c',1]]);
  rows[0].display_order=1;rows[2].display_order=0;
  expect(categoryGroups(rows)[0].sections.map(row=>row.id)).toEqual(['c','a']);
});
it('starts editors at their category position and new drafts at the Unassigned end',()=>{
  const model:Model={revision:1,away:false,entity_settings:{},schedules:[section('a','Heating',1),section('b','Heating',0),{...section('c','',0),category:null}]};
  expect(begin(model,model.schedules[0]).display_position).toBe(1);
  expect(begin(model).display_position).toBe(1);
});
it('validates the effective local temperature rather than a dormant pool value',()=>{
  const model:Model={revision:1,away:false,entity_settings:{key:{entity_id:'climate.test',setback:{value:13,unit:'°C'}}},schedules:[{
    id:'s',name:'Test',entities:[{entity_key:'key',target:{value:21,unit:'°C'},setback:{value:100,unit:'°C'},setback_shared:false}],sub_schedules:[{id:'sub',days:[0],bands:[]}]
  }]};
  const draft=begin(model,model.schedules[0]),caps=[{entity_id:'climate.test',name:'Test',supported:true,available:true,unit:'°C',min:7,max:35,step:.5}];
  expect(draftError(draft,caps)).toContain('temperature');
  draft.section.entities[0].setback_shared=true;
  expect(draftError(draft,caps)).toBe('');
});
