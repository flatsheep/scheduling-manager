import type {Capability,Draft,Hass} from './types';

const pickerTag='ha-entity-picker';
type EntitiesCard=CustomElementConstructor & {getConfigElement?:()=>Promise<HTMLElement>};
type CardHelpers={createCardElement:(config:{type:'entities';entities:never[]})=>HTMLElement};

// HA's picker consumes Lit contexts across the card's shadow root. Standalone
// previews can have the element registered without the required providers.
function hasPickerContext(host:HTMLElement,contexts:string[]):boolean {
  return contexts.every(context=>{
    let provided=false;
    host.dispatchEvent(Object.assign(new Event('context-request',{bubbles:true,composed:true}),{
      context,contextTarget:host,subscribe:false,callback:(value:unknown)=>{provided=!!value;},
    }));
    return provided;
  });
}

async function loadPicker(){
  // Let Lovelace load its own Entities editor dependencies. The editor is
  // never mounted; no assumption about the names of HA's compiled chunks.
  let card=customElements.get('hui-entities-card') as EntitiesCard|undefined;
  if(!card?.getConfigElement){
    const load=(window as Window & {loadCardHelpers?:()=>Promise<CardHelpers>}).loadCardHelpers;
    if(!load)return;
    const helpers=await load();
    helpers.createCardElement({type:'entities',entities:[]});
    card=await customElements.whenDefined('hui-entities-card');
  }
  if(!customElements.get(pickerTag)&&card.getConfigElement){
    await card.getConfigElement();
    await customElements.whenDefined(pickerTag);
  }
}

export async function nativePickerReady(host:HTMLElement):Promise<boolean>{
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try{
    if(!hasPickerContext(host,['states','hassRegistries','hassInternationalization','hassConfig']))return false;
    if(!customElements.get(pickerTag)){
      // Also accept registration by HA's own in-flight dashboard import.
      await Promise.race([loadPicker(),customElements.whenDefined(pickerTag),
        new Promise<void>(resolve=>{timeout=setTimeout(resolve,2000);})]);
    }
    const picker=customElements.get(pickerTag);
    return !!picker && 'includeEntities' in picker.prototype && 'value' in picker.prototype;
  }catch{return false;}
  finally{clearTimeout(timeout);}
}

// HA 20261125.5 loads ha-area-picker through the single-area selector. Use
// that public loader if necessary; don't attach any private bundle URLs.
export async function nativeAreaReady(host:HTMLElement,hass:Hass):Promise<boolean>{
  let loader:HTMLElement|undefined;
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    if(!hasPickerContext(host,['areas','floors','entities','devices','states','hassApi','hassInternationalization']))return false;
    if(!customElements.get('ha-area-picker')&&customElements.get('ha-selector')&&host.shadowRoot){
      loader=Object.assign(document.createElement('ha-selector'),{
        hass,selector:{area:{}},required:false,disabled:true,hidden:true,inert:true,
      });
      host.shadowRoot.append(loader);
      await Promise.race([customElements.whenDefined('ha-area-picker'),new Promise<void>(resolve=>{timer=setTimeout(resolve,1500);})]);
    }
    const proto=customElements.get('ha-area-picker')?.prototype;
    return !!proto&&'noAdd' in proto&&'excludeAreas' in proto&&'value' in proto;
  }catch{return false;}
  finally{clearTimeout(timer);loader?.remove();}
}

export interface EntityFilters {domain:string;areaId:string}
export const allEntities=():EntityFilters=>({domain:'',areaId:''});
export const domainOf=(cap:Capability)=>cap.entity_id.split('.')[0];

export function areaOf(hass:Hass,id:string){
  const entity=hass.entities?.[id];
  return entity?.area_id||(entity?.device_id?hass.devices?.[entity.device_id]?.area_id:undefined);
}

export function matchesEntity(cap:Capability,hass:Hass,filters:EntityFilters){
  return (!filters.domain||domainOf(cap)===filters.domain)&&
    (!filters.areaId||!!hass.areas?.[filters.areaId]&&areaOf(hass,cap.entity_id)===filters.areaId);
}

export function filterChoices(choices:Capability[],hass:Hass){
  const eligible=choices.filter(c=>selectable(c,hass));
  const domains=[...new Set(eligible.map(domainOf))];
  const ids=new Set(eligible.map(c=>areaOf(hass,c.entity_id)));
  const areas=Object.values(hass.areas??{}).filter(area=>ids.has(area.area_id));
  return {domains,areas};
}

// Use the backend's permission-filtered capabilities, not a second domain list.
// A member of another schedule is still eligible.
export function entityChoices(caps:Capability[],draft:Draft):Capability[]{
  const existing=new Set(draft.section.entities.map(m=>draft.settings[m.entity_key].entity_id));
  return caps.filter(c=>c.supported&&!existing.has(c.entity_id));
}

export function selectable(cap:Capability|undefined,hass:Hass):boolean {
  if(!cap?.available||!cap.supported)return false;
  const entry=hass.entities?.[cap.entity_id];
  if(entry?.disabled_by||(entry?.device_id&&hass.devices?.[entry.device_id]?.disabled_by))return false;
  const state=hass.states[cap.entity_id];
  return !!state&&state.state!=='unavailable'&&state.state!=='unknown';
}
