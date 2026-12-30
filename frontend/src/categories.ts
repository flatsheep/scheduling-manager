import type {EntityLocation,Section} from './types';
import {english,type Translate} from './i18n';

export type Selection = string[]|null;
export interface ScheduleFilters {categories:Selection;areas:Selection;floors:Selection;activity:Selection}
export interface FilterOption {value:string;label:string}
export type FilterOptions = Record<keyof ScheduleFilters,FilterOption[]>;
export interface CategoryGroup {key:string;name:string;sections:Section[];active:number}
export const allFilters=():ScheduleFilters=>({categories:null,areas:null,floors:null,activity:null});
export const categoryKey=(section:Section)=>section.category?.trim()?`category:${section.category.trim()}`:'none';

export function categories(sections:Section[]):string[] {
  return [...new Set(sections.map(section=>section.category?.trim()).filter((name):name is string=>!!name))].sort((a,b)=>a.localeCompare(b));
}
export function categoryOptions(sections:Section[]):string[] {
  return [...(sections.some(section=>categoryKey(section)==='none')?['none']:[]),...categories(sections).map(name=>`category:${name}`)];
}
export function normalizeFilter(selection:Selection,options:string[]):Selection {
  if(selection===null)return null;
  const retained=[...new Set(selection)].filter(value=>options.includes(value));
  return retained.length===options.length||selection.length>0&&retained.length===0?null:retained;
}
export function filterOptions(sections:Section[],locations:Record<string,EntityLocation>={},t:Translate=english.t):FilterOptions {
  const locationOptions=(dimension:'area'|'floor'):FilterOption[]=>{
    const found=new Map<string,string>();
    for(const section of sections)for(const member of section.entities){
      const location=locations[member.entity_key],id=location?.[`${dimension}_id`];
      const value=id?`${dimension}:${id}`:'none';
      found.set(value,id?(location[`${dimension}_name`]??id):t(dimension==='area'?'noArea':'noFloor'));
    }
    return [...found].map(([value,label])=>({value,label})).sort((a,b)=>a.value==='none'?-1:b.value==='none'?1:a.label.localeCompare(b.label));
  };
  return {categories:categoryOptions(sections).map(value=>({value,label:value==='none'?t('unassigned'):value.slice(9)})),
    areas:locationOptions('area'),floors:locationOptions('floor'),
    activity:[{value:'active',label:t('activeNow')},{value:'inactive',label:t('inactiveNow')}]};
}
export function normalizeFilters(filters:ScheduleFilters,options:FilterOptions):ScheduleFilters {
  return Object.fromEntries(Object.entries(options).map(([key,values])=>[key,normalizeFilter(filters[key as keyof ScheduleFilters],values.map(value=>value.value))])) as unknown as ScheduleFilters;
}
export function isFiltered(filters:ScheduleFilters):boolean {return Object.values(filters).some(value=>value!==null);}
export function visibleSchedules(sections:Section[],filters:ScheduleFilters,locations:Record<string,EntityLocation>={},active:Record<string,boolean>={},editingId?:string):Section[] {
  const includes=(selection:Selection,value:string)=>selection===null||selection.includes(value);
  return sections.filter(section=>section.id===editingId||includes(filters.categories,categoryKey(section))&&
    includes(filters.activity,active[section.id]?'active':'inactive')&&
    (filters.areas===null&&filters.floors===null||section.entities.some(member=>{
      const location=locations[member.entity_key];
      return includes(filters.areas,location?.area_id?`area:${location.area_id}`:'none')&&
        includes(filters.floors,location?.floor_id?`floor:${location.floor_id}`:'none');
    })));
}
export function categoryGroups(sections:Section[],active:Record<string,boolean>={},preview?:{id:string;position:number},t:Translate=english.t):CategoryGroup[] {
  const groups=new Map<string,CategoryGroup>();
  for(const section of sections){
    const key=categoryKey(section);
    if(!groups.has(key))groups.set(key,{key,name:section.category?.trim()||t('unassigned'),sections:[],active:0});
    const group=groups.get(key)!;group.sections.push(section);if(active[section.id])group.active++;
  }
  for(const group of groups.values()){
    const positions=new Map(group.sections.map((section,index)=>[section.id,index]));
    group.sections.sort((a,b)=>(a.display_order??positions.get(a.id)!)-(b.display_order??positions.get(b.id)!));
    if(preview){const at=group.sections.findIndex(section=>section.id===preview.id);if(at!==-1){const [edited]=group.sections.splice(at,1);group.sections.splice(Math.max(0,Math.min(preview.position,group.sections.length)),0,edited);}}
  }
  return [...groups.values()];
}
