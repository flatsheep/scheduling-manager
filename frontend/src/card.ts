import {LitElement, html, css, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {repeat} from 'lit/directives/repeat.js';
import type {Band, Capability, Draft, DynamicTime, EntityState, Hass, Saved, Section, Setting, Sub, Temperature} from './types';
import {bandError, begin, draftError, localClock, newSub, parseTime, time, uuid, validState, validTemperature} from './draft';
import {english,languages,Localizer,preference,preferenceKey,readPreference,resolveLanguage,savePreference,type Preference,type Translate} from './i18n';
import {viewTitle} from './view-title';
import {allFilters,categories,categoryGroups,categoryKey,filterOptions,isFiltered,normalizeFilters,visibleSchedules,type CategoryGroup,type FilterOption,type ScheduleFilters} from './categories';
import './timeline';
import {predictedMinute,resolvedBand,solarEvents,solarDate,validDynamic} from './dynamic';
import {awayUntilLabel,localDateTime} from './away';
import {policyFields,recurrence} from './policy';
import {allEntities,areaOf,entityChoices,filterChoices,matchesEntity,nativeAreaReady,nativePickerReady,selectable,type EntityFilters} from './entity-picker';
import {typeName} from './entity-types';
import type {Policy} from './types';
import {bandDisabled} from './bands';
import {setbackFor} from './setbacks';

declare const __SCHEDULING_MANAGER_CARD_VERSION__:string;

type Popup = {kind:'global';revision:number;settings:Policy;original:Policy} | {kind:'schedule';settings:Policy} |
  {kind: 'name'; value: string} | {kind:'entities'; loading?:boolean; native:boolean; nativeArea:boolean; filters:EntityFilters; query: string; selected?: string; target?: number; setback?: number;shared?:boolean; start?:EntityState;end?:EntityState} |
  {kind:'temperature'; key: string; target: boolean; value: number;shared?:boolean} | {kind:'state';key:string;start:boolean;value:EntityState} | {kind:'sub-disable';sub:Sub;disabled:boolean;disableMode:'permanent'|'until';until?:string} | {kind:'band'; settings?:Policy; band?: Band; start: string; end: string; start_dynamic?:DynamicTime;end_dynamic?:DynamicTime; disabled?:boolean;disableMode?:'permanent'|'until';until?:string;one_off?:boolean; reason?: boolean} | {kind:'subs'} |
  {kind:'category';choice:string;name:string}|{kind:'filters';filters:ScheduleFilters}|{kind:'preview-subs';sectionId:string}|{kind:'away';revision:number;mode:'now'|'until';until:string}|
  {kind:'activation-config';choice:string}|{kind:'activation-start';sectionId:string;minutes:number}|{kind:'activation-notice'};

const activationDurations=Array.from({length:24},(_,i)=>(i+1)*15);
const minuteMs=60_000;

function activationCountdown(deadline:string,t:Translate) {
  const minutes=Math.max(0,Math.ceil((Date.parse(deadline)-Date.now())/minuteMs));
  const hours=Math.floor(minutes/60),rest=minutes%60;
  return (hours?t('hoursShort',{n:hours}):'')+(rest||!hours?t('minutesShort',{n:rest}):'');
}

export class SchedulingManagerCard extends LitElement {
  static properties = {hass: {attribute:false,noAccessor:true}, saved:{state:true}, draft:{state:true}, popup:{state:true}, confirmation:{state:true}, error:{state:true}, connectionMessage:{state:true}, busy:{state:true}, awayAction:{state:true}, clock:{state:true}, caps:{state:true},filters:{state:true},collapsedCategories:{state:true},sharedTime:{state:true},peek:{state:true}};
  private _hass?: Hass;
  private i18n=english;
  private userId?:string;
  private choice:Preference='auto';
  private temporary=false;
  private get t(){return this.i18n.t;}
  private get canSetPolicy(){return this.saved?.editable&&!this.draft;}
  private refreshLanguage=()=>{
    this.temporary=false;
    this.choice=readPreference(this.userId);
    this.resolveLocale();
    this.requestUpdate();
  };
  private resolveLocale(){
    const language=resolveLanguage(this.choice,this._hass?.language);
    if(language!==this.i18n.language){
      this.i18n=new Localizer(language);
      this.requestUpdate('i18n');
    }
  }
  private changeLanguage(event:Event){
    this.choice=preference((event.target as HTMLSelectElement).value);
    this.temporary=!savePreference(this.userId,this.choice);
    this.resolveLocale();
    this.requestUpdate();
  }
  private languageField(){
    const {t}=this.i18n;
    return html`<label class="language">${t('language')}
      <select aria-label=${t('language')} aria-describedby="language-help" .value=${live(this.choice)} @change=${this.changeLanguage}>
        ${Object.entries(languages).map(([code,name])=>html`<option value=${code} lang=${code==='auto'?nothing:code} ?selected=${this.choice===code}>${name}</option>`)}
      </select></label>
      <small id="language-help" role="status">${t(this.temporary?'temporary':'preference')}</small>`;
  }
  private hassViewSignature='';
  saved?: Saved;
  draft?: Draft;
  popup?: Popup;
  caps: Capability[] = [];
  error: ''|(()=>string) = '';
  busy = false;
  private awayAction?:'on'|'off';
  clock = localClock('UTC');
  private filters:ScheduleFilters=allFilters();
  private collapsedCategories=new Set<string>();
  private sharedTime?:{left:number;top:number;height:number};
  private layoutResize?:ResizeObserver;
  private layoutFrame?:number;
  private sharedScroll?:number;
  private lastLayoutWidth?:number;
  private followCurrentOnResize=false;
  private peek?:{sectionId:string;subId:string;day:number};
  private peekTimer?:ReturnType<typeof setTimeout>;
  private emptyTimeline:Sub={id:'empty-view',days:[],bands:[]};
  private peekInteraction=(event:Event)=>{
    if(this.popup?.kind==='preview-subs'){
      if(event instanceof KeyboardEvent&&event.key==='Escape'){this.closePreviewChooser();return;}
      const chooser=event.composedPath().some(node=>node instanceof HTMLElement&&node.dataset.previewChooser===(this.popup as Extract<Popup,{kind:'preview-subs'}>).sectionId);
      if(chooser)return;
      if(event.type==='pointerdown')this.closePreviewChooser();
    }
    if(!this.peek)return;
    if(event instanceof KeyboardEvent&&event.key==='Escape'){this.hidePeek();return;}
    const path=event.composedPath();
    const inside=path.some(node=>node instanceof HTMLElement&&node.dataset.previewScope===this.peek!.sectionId);
    const day=path.some(node=>node instanceof HTMLElement&&(node.classList.contains('view-day')||node.classList.contains('view-sub-number')));
    if(event.type==='pointerdown'&&!(inside&&day))this.hidePeek();
  };
  private unsubscribe?: () => void;
  private connection?: Hass['connection'];
  private interval?: ReturnType<typeof setInterval>;
  private activationTimer?: ReturnType<typeof setTimeout>;
  private epoch = 0;
  private operation = 0;
  private discovery = 0;
  private read = 0;
  private accept(data:Saved, previous?:Saved){
    if(this.saved && (data.model.revision<this.saved.model.revision ||
      (previous && this.saved!==previous && data.model.revision===this.saved.model.revision)))return;
    this.saved=data;this.updateClock();
  }
  private async mutate(message:Record<string,unknown>):Promise<boolean>{
    const token=++this.operation, previous=this.saved, popup=this.popup, draft=this.draft;
    const current=()=>token===this.operation&&this.isConnected&&this.popup===popup&&this.draft===draft;
    this.busy=true;this.error='';
    try{
      const data=await this.hass.callWS<Saved>(message);
      if(!current())return false;
      this.accept(data,previous);return true;
    }catch(error){
      if(current()){
        if((error as {code?:string})?.code==='schedule_active')this.popup={kind:'activation-notice'};
        else this.fail(error);
      }
      return false;
    }finally{if(token===this.operation){this.busy=false;this.awayAction=undefined;}}
  }
  private retry?: ReturnType<typeof setTimeout>;
  private retryDelay = 1000;
  private connectionMessage: ''|(()=>string) = '';
  private connectionReady = () => {void this.connect();};
  private connectionLost = () => {this.stopConnectionAttempt();};
  private confirmation?: {message:()=>string; resolve:(yes:boolean)=>void};
  private beforeClose = (event:BeforeUnloadEvent) => {if(this.draft){event.preventDefault();event.returnValue='';}};
  private resume = () => {this.updateClock();void this.load();};
  private popupTrigger?:HTMLElement;
  private previewLayout=()=>{
    if(this.popup?.kind==='preview-subs')this.placePreviewOptions();
    if(this.popup?.kind==='global'){
      const rect=this.shadowRoot!.querySelector('.settings-cog')!.getBoundingClientRect();
      const menu=this.shadowRoot!.querySelector<HTMLElement>('.popup-global');
      if(!menu)return;
      const top=Math.max(8,Math.min(rect.bottom+6,innerHeight-200));
      menu.style.top=`${top}px`;
      menu.style.maxHeight=`calc(100dvh - ${top+8}px)`;
      menu.style.right=`${Math.max(8,Math.min(innerWidth-rect.right,innerWidth-menu.offsetWidth-8))}px`;
    }
  };

  set hass(value: Hass) {
    this._hass = value;
    const changedUser=this.userId!==value.user?.id;
    if(changedUser){
      this.userId=value.user?.id;
      this.refreshLanguage();
      this.saved=undefined;this.draft=undefined;this.popup=undefined;this.error='';this.caps=[];
      this.filters=allFilters();this.collapsedCategories=new Set();this.hidePeek();
      this.confirmation?.resolve(false);this.confirmation=undefined;
    }else this.resolveLocale();
    const reconnect=this.isConnected&&(changedUser||this.connection!==value.connection);
    if(reconnect)void this.connect();
    const ids=new Set(Object.values({...this.saved?.model.entity_settings,...this.draft?.settings}).map(setting=>setting.entity_id));
    const registry=[];
    if(this.popup?.kind==='entities'){
      const p=this.popup;
      for(const cap of this.caps)if(cap.supported){
        ids.add(cap.entity_id);
        registry.push([areaOf(value,cap.entity_id),selectable(cap,value)]);
        if(cap.entity_id===p.selected&&!matchesEntity(cap,value,p.filters))this.changeFilters(p,p.filters);
      }
      registry.push(Object.values(value.areas??{}).map(a=>[a.area_id,a.name]));
    }
    const signature=JSON.stringify([viewTitle(this),registry,...Array.from(ids,eid=>{const state=value.states[eid];return[eid,state?.attributes.friendly_name,!!state,state?.state==='unknown'||state?.state==='unavailable'];})]);
    if(reconnect||signature!==this.hassViewSignature){this.hassViewSignature=signature;this.requestUpdate();}
  }
  get hass(): Hass {return this._hass!;}
  setConfig(_config: Record<string,unknown>) {this.requestUpdate();}
  getCardSize() {return 3 + (this.saved?.model.schedules.length ?? 0) * 3;}
  connectedCallback() {
    super.connectedCallback();
    this.refreshLanguage();
    window.addEventListener('storage',this.preferenceChanged);
    window.addEventListener('scheduling-manager-language',this.refreshLanguage);
    this.interval = setInterval(()=>this.updateClock(), 30000);
    document.addEventListener('visibilitychange', this.resume);
    window.addEventListener('beforeunload',this.beforeClose);
    document.addEventListener('pointerdown',this.peekInteraction,true);document.addEventListener('keydown',this.peekInteraction,true);
    document.addEventListener('scroll',this.previewLayout,true);window.addEventListener('resize',this.previewLayout);
    this.layoutResize=new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(this.lastLayoutWidth===undefined||Math.abs(width-this.lastLayoutWidth)>1)this.followCurrentOnResize=true;this.lastLayoutWidth=width;this.queueTimeLayout();});this.layoutResize.observe(this);
    if (this._hass) void this.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback(); this.stopConnectionAttempt(); this.unwatchConnection();
    window.removeEventListener('storage',this.preferenceChanged);
    window.removeEventListener('scheduling-manager-language',this.refreshLanguage);
    clearInterval(this.interval); document.removeEventListener('visibilitychange',this.resume);
    clearTimeout(this.activationTimer);
    window.removeEventListener('beforeunload',this.beforeClose);
    document.removeEventListener('pointerdown',this.peekInteraction,true);document.removeEventListener('keydown',this.peekInteraction,true);clearTimeout(this.peekTimer);this.peekTimer=undefined;this.peek=undefined;
    document.removeEventListener('scroll',this.previewLayout,true);window.removeEventListener('resize',this.previewLayout);
    this.layoutResize?.disconnect();if(this.layoutFrame!==undefined)cancelAnimationFrame(this.layoutFrame);this.layoutFrame=undefined;
  }
  private preferenceChanged=(event:StorageEvent)=>{
    if(!event.key||(this.userId&&event.key===preferenceKey(this.userId)))this.refreshLanguage();
  };
  private async connect() {
    if(!this.isConnected||!this._hass)return;
    this.stopConnectionAttempt();
    const token=this.epoch,connection=this.hass.connection;
    if(this.connection!==connection){
      this.unwatchConnection();this.connection=connection;
      connection.addEventListener?.('ready',this.connectionReady);
      connection.addEventListener?.('disconnected',this.connectionLost);
    }
    try {
      if(!await this.load(token))return;
      const unsubscribe = await connection.subscribeMessage<Saved>(data=>{if(token===this.epoch)this.accept(data);}, {type:'scheduling_manager/subscribe'});
      if(token!==this.epoch)unsubscribe();else this.unsubscribe=unsubscribe;
      if(token===this.epoch){this.retryDelay=1000;this.connectionMessage='';}
    } catch(e) {this.retryConnection(e,token);}
  }
  private stopConnectionAttempt() {
    this.operation++;this.discovery++;this.read++;this.busy=false;this.awayAction=undefined;
    if(this.popup?.kind==='entities'&&this.popup.loading)this.popup=undefined;
    this.epoch++;clearTimeout(this.retry);this.retry=undefined;
    this.unsubscribe?.();this.unsubscribe=undefined;
  }
  private unwatchConnection() {
    this.connection?.removeEventListener?.('ready',this.connectionReady);
    this.connection?.removeEventListener?.('disconnected',this.connectionLost);
    this.connection=undefined;
  }
  private retryConnection(error:unknown,token:number) {
    if(token!==this.epoch||!this.isConnected)return;
    const failure=error as {code?:string;message?:string};
    this.connectionMessage=failure?.code==='unknown_command'||failure?.code==='not_loaded'
      ?()=>this.t('waiting'):()=>this.t('reconnect',{error:failure?.message??String(error)});
    clearTimeout(this.retry);this.retry=setTimeout(()=>void this.connect(),this.retryDelay);
    this.retryDelay=Math.min(this.retryDelay*2,30000);
  }
  private async load(token=this.epoch):Promise<boolean> {
    if(!this._hass)return false;
    const hass=this.hass, previous=this.saved, read=++this.read;
    try {
      const saved=await hass.callWS<Saved>({type:'scheduling_manager/get'});
      if(token!==this.epoch||!this.isConnected)return false;
      if(read===this.read)this.accept(saved,previous);
      return true;
    } catch(e){if(read===this.read)this.retryConnection(e,token);return false;}
  }
  private async refreshCaps():Promise<boolean> {
    const token=++this.discovery,draft=this.draft,popup=this.popup;
    const current=()=>token===this.discovery&&this.isConnected&&draft===this.draft&&popup===this.popup;
    try {const caps=await this.hass.callWS<Capability[]>({type:'scheduling_manager/capabilities'});
      if(!current())return false;this.caps=caps;return true;}
    catch(e){if(current())this.fail(e);return false;}
  }
  private updateClock() {const clock=localClock(this.saved?.timezone ?? 'UTC');if(clock.day!==this.clock.day||clock.minute!==this.clock.minute||clock.weekday!==this.clock.weekday)this.clock=clock;}
  private get reloadBlocked() {return !!(this.draft||this.busy||this.popup||this.confirmation);}
  private reloadDashboard() {if(!this.reloadBlocked)window.location.reload();}
  private cardUpdateNotice() {
    const available=this.saved?.card_version;
    if(!available||available===__SCHEDULING_MANAGER_CARD_VERSION__)return nothing;
    return html`<div class="card-update"><p role="status">${this.t('reloadNotice',{version:available})}${this.reloadBlocked?' '+this.t(this.draft?'finishEdit':'finishAction'):''}</p><button type="button" ?disabled=${this.reloadBlocked} @click=${this.reloadDashboard}>${this.t('reload')}</button></div>`;
  }
  private hidePeek(){clearTimeout(this.peekTimer);this.peekTimer=undefined;this.peek=undefined;}
  private resetPeekTimer(){clearTimeout(this.peekTimer);this.peekTimer=setTimeout(()=>this.hidePeek(),10000);}
  private openPreviewChooser(section:Section){if(this.popup?.kind==='preview-subs'&&this.popup.sectionId===section.id){this.closePreviewChooser();return;}clearTimeout(this.peekTimer);this.peekTimer=undefined;this.popup={kind:'preview-subs',sectionId:section.id};}
  private closePreviewChooser(){this.popup=undefined;if(this.peek)this.resetPeekTimer();}
  private previewDay(section:Section,day:number){
    if(this.peek?.sectionId===section.id&&this.peek.day===day){this.hidePeek();return;}
    const sub=section.sub_schedules.find(schedule=>schedule.days.includes(day));if(!sub)return;
    if(sub.days.includes(this.clock.day)){this.hidePeek();return;}
    this.peek={sectionId:section.id,subId:sub.id,day};this.resetPeekTimer();
  }
  private queueTimeLayout() {
    if(this.layoutFrame!==undefined||!this.isConnected)return;
    this.layoutFrame=requestAnimationFrame(()=>{this.layoutFrame=undefined;this.measureEntityLists();this.positionDisabledLabels();this.measureSharedTime();this.previewLayout();});
  }
  private syncTimelineScroll(event:Event) {
    const source=event.currentTarget as HTMLElement;
    this.sharedScroll=source.scrollLeft;
    this.shadowRoot?.querySelectorAll<HTMLElement>('hsm-timeline').forEach(timeline=>{if(timeline!==source&&Math.abs(timeline.scrollLeft-source.scrollLeft)>1)timeline.scrollLeft=source.scrollLeft;});
    this.queueTimeLayout();
  }
  private measureSharedTime() {
    const root=this.shadowRoot,card=root?.querySelector('ha-card'),sections=Array.from(root?.querySelectorAll('section')??[]);
    if(!card||!sections.length){if(this.sharedTime)this.sharedTime=undefined;return;}
    const bounds=card.getBoundingClientRect();
    const timeline=root!.querySelector<HTMLElement>('hsm-timeline');
    const canvas=timeline?.shadowRoot?.querySelector('svg');
    const region=sections[0].querySelector('.timeline-region')!.getBoundingClientRect();
    let screenX:number;
    if(canvas?.getScreenCTM()){
      const width=canvas.viewBox.baseVal.width;
      screenX=new DOMPoint(40+this.clock.minute/1440*(width-80),0).matrixTransform(canvas.getScreenCTM()!).x;
      const viewport=timeline!.getBoundingClientRect();
      if(screenX<viewport.left||screenX>viewport.right){
        if(this.followCurrentOnResize){this.followCurrentOnResize=false;timeline!.scrollLeft=40+this.clock.minute/1440*(width-80)-viewport.width/2;this.sharedScroll=timeline!.scrollLeft;root!.querySelectorAll<HTMLElement>('hsm-timeline').forEach(row=>{row.scrollLeft=timeline!.scrollLeft;});this.queueTimeLayout();return;}
        if(this.sharedTime)this.sharedTime=undefined;return;
      }
    } else {
      const minimum=parseFloat(getComputedStyle(this).getPropertyValue('--timeline-min-width'))||900;
      const width=Math.max(minimum,region.width),point=40+this.clock.minute/1440*(width-80);
      const scroll=this.sharedScroll??Math.max(0,Math.min(width-region.width,point-region.width/2));
      screenX=region.left+point-scroll;
    }
    this.followCurrentOnResize=false;
    const firstCanvas=sections[0].querySelector('hsm-timeline')?.shadowRoot?.querySelector('svg');
    const top=(firstCanvas?.getBoundingClientRect().top??sections[0].getBoundingClientRect().top+36)-bounds.top;
    const height=sections[sections.length-1].getBoundingClientRect().bottom-bounds.top-top-8;
    const next={left:screenX-bounds.left,top,height};
    if(!this.sharedTime||Object.keys(next).some(key=>Math.abs(next[key as keyof typeof next]-this.sharedTime![key as keyof typeof next])>.5))this.sharedTime=next;
  }
  private fail(error:unknown) {
    const failure=error as {code?:string;message?:string};
    this.error=()=>this.i18n.feedback(failure?.message??String(error),failure?.code);
  }
  private changed() {this.draft={...this.draft!};this.openEditingCategory();}
  private orderPeers(){const draft=this.draft!;return this.saved!.model.schedules.filter(section=>section.id!==draft.section.id&&categoryKey(section)===categoryKey(draft.section));}
  private moveSchedule(direction:number){const draft=this.draft!;draft.display_position=Math.max(0,Math.min(this.orderPeers().length,(draft.display_position??0)+direction));this.changed();}
  private openEditingCategory(){if(this.draft&&this.collapsedCategories.has(categoryKey(this.draft.section))){const next=new Set(this.collapsedCategories);next.delete(categoryKey(this.draft.section));this.collapsedCategories=next;}}
  private ask(message:()=>string):Promise<boolean> {const epoch=this.epoch,draft=this.draft;return new Promise(resolve=>{this.confirmation={message,resolve:yes=>resolve(yes&&epoch===this.epoch&&draft===this.draft)};});}
  private async discard(): Promise<boolean> {if(this.draft&&!await this.ask(()=>this.t('discard')))return false;this.draft=undefined;this.popup=undefined;this.error='';return true;}
  private async edit(section: Section) {this.hidePeek();if(!await this.discard()||!await this.refreshCaps()||this.draft||this.popup)return;const current=this.saved!.model.schedules.find(s=>s.id===section.id);if(current){this.draft=begin(this.saved!.model,current);this.openEditingCategory();}}
  private async save() {
    const draft=this.draft!;const invalid=draftError(draft,this.caps);if(invalid){this.error=()=>draftError(draft,this.caps,this.t);return;}
    for(const sub of draft.section.sub_schedules){const name=this.subName(sub);if(name)sub.name=name;else delete sub.name;}
    if(draft.deleted&&draft.isNew){this.draft=undefined;return;}
    this.busy=true;this.error='';
    const settings:Record<string,Setting>={};
    if(!draft.deleted)for(const member of draft.section.entities)settings[member.entity_key]=draft.settings[member.entity_key];
    if(await this.mutate({type:'scheduling_manager/save_section',expected_revision:draft.revision,operation:draft.deleted?'delete':'upsert',section_id:draft.section.id,...(!draft.deleted?{section:draft.section,settings,display_position:draft.display_position}:{})})&&this.draft===draft){
      this.draft=undefined;this.popup=undefined;
    }
  }
  private openAway(){
    this.hidePeek();this.error='';
    const until=this.saved!.model.away_until;
    this.popup={kind:'away',revision:this.saved!.model.revision,mode:until?'until':'now',until:localDateTime(this.saved!.timezone,until?new Date(until):new Date(Date.now()+86400000))};
  }
  private async rebind(key:string,replacement:string){
    const saved=this.saved!,id=saved.model.entity_settings[key].entity_id;
    if(await this.ask(()=>this.t('confirmRebind',{id}))&&this.saved===saved){
      await this.mutate({type:'scheduling_manager/rebind',entity_key:key,replacement_id:replacement,expected_revision:saved.model.revision});
    }
  }
  private async away(enabled:boolean,until?:string|null):Promise<boolean> {
    this.busy=true;this.awayAction=enabled?'on':'off';this.error='';
    const revision=this.popup?.kind==='away'?this.popup.revision:this.saved!.model.revision;
    return this.mutate({type:'scheduling_manager/set_away',away:enabled,expected_revision:revision,...(until!==undefined?{until}:{})});
  }
  private async toggleSection(section:Section) {
    await this.mutate({type:'scheduling_manager/set_section_enabled',expected_revision:this.saved!.model.revision,section_id:section.id,enabled:section.enabled===false});
  }
  private toggleActivation(section:Section) {
    this.hidePeek();this.error='';
    if(this.saved!.active_schedules?.[section.id]){this.popup={kind:'activation-notice'};return;}
    if(this.saved!.activation_until?.[section.id]){void this.setActivation(section.id,false);return;}
    if(section.activate_now==='prompt'){this.popup={kind:'activation-start',sectionId:section.id,minutes:15};return;}
    void this.setActivation(section.id,true);
  }
  private armActivationCountdown() {
    clearTimeout(this.activationTimer);
    if(!this.isConnected)return;
    const now=Date.now();
    let next=Infinity;
    for(const deadline of Object.values(this.saved?.activation_until??{})){
      const remaining=Date.parse(deadline)-now;
      if(remaining>0)next=Math.min(next,remaining%minuteMs||minuteMs);
    }
    if(Number.isFinite(next))this.activationTimer=setTimeout(()=>{
      this.requestUpdate();this.armActivationCountdown();
    },next);
  }
  private async setActivation(sectionId:string,active:boolean,minutes?:number) {
    const popup=this.popup;
    if(await this.mutate({type:'scheduling_manager/set_activation',expected_revision:this.saved!.model.revision,section_id:sectionId,active,...(minutes!==undefined?{minutes}:{})})&&popup===this.popup&&popup?.kind==='activation-start')this.popup=undefined;
  }
  private addBand(detail:{start:number;end:number;reason?:string;method?:string}) {
    const sub=this.draft!.section.sub_schedules[this.draft!.selected];
    if(sub.bands.length>=10){this.error=()=>this.t('limit');return;}
    if(detail.reason){if(detail.method==='doubleclick'){this.error=()=>this.t('noHour');return;}this.popup={kind:'band',start:time(Math.min(detail.start,1435)),end:time(Math.min(detail.end,1440)),reason:true};return;}
    sub.bands.push({id:uuid(),start_minute:detail.start,end_minute:detail.end});sub.bands.sort((a,b)=>a.start_minute-b.start_minute);this.changed();
  }
  private async removeBand(band:Band):Promise<boolean> {if(await this.ask(()=>this.t('confirmBand',{start:time(band.start_minute),stop:time(band.end_minute)}))){const sub=this.draft!.section.sub_schedules[this.draft!.selected];sub.bands=sub.bands.filter(b=>b.id!==band.id);this.changed();return true;}return false;}
  private editBand(band:Band){this.popup={kind:'band',band,settings:this.overrides(band),start:time(band.start_minute),end:time(band.end_minute),start_dynamic:band.start_dynamic?{...band.start_dynamic}:undefined,end_dynamic:band.end_dynamic?{...band.end_dynamic}:undefined,disabled:bandDisabled(band),disableMode:band.disabled_until?'until':'permanent',until:band.disabled_until};}
  private overrides(value:Policy):Policy {
    return {enforcement:value.enforcement??'inherit', recovery:value.recovery??'inherit'};
  }
  private openSettings(){
    const model=this.saved!.model;
    this.error='';
    const original:Policy={enforcement:model.enforcement??'flexible',recovery:model.recovery??'enabled'};
    this.popup={kind:'global',revision:model.revision,original,settings:{...original}};
  }
  private settingsButton(section?:Section){
    const kind=section?'schedule':'global';
    const label=this.t(section?'scheduleSettings':'global');
    return html`<button type="button" class=${section?'schedule-settings':'settings-cog'}
      aria-label=${label} title=${label} aria-haspopup="dialog" aria-expanded=${this.popup?.kind===kind}
      ?disabled=${this.busy} @click=${()=>{
        if(!section){this.openSettings();return;}
        this.error='';this.popup={kind:'schedule',settings:this.overrides(section)};
      }}><ha-icon icon=${section?'mdi:tune':'mdi:cog'} aria-hidden="true"></ha-icon></button>`;
  }
  private solarFor(sub?:Sub){return this.saved?.solar_times?.[solarDate(this.saved.timezone,sub&&!sub.days.includes(this.clock.day)?sub.days[0]:undefined)];}
  private async temperature(key:string,target:boolean) {
    const sectionId=this.draft?.section.id;
    if(!await this.refreshCaps()||!this.draft||this.draft.section.id!==sectionId)return;
    const member=this.draft.section.entities.find(m=>m.entity_key===key);
    const value=target?member?.target:member?setbackFor(member,this.draft.settings[key]):undefined;
    if(!value)return;
    const cap=this.cap(key);
    let converted=value.value;
    if(value.unit!==cap?.unit&&cap)converted=cap.unit==='°F'?value.value*9/5+32:(value.value-32)*5/9;
    this.popup={kind:'temperature',key,target,value:converted,shared:member?.setback_shared??false};
  }
  private cap(key:string) {return this.caps.find(c=>c.entity_id===(this.draft?.settings[key]??this.saved?.model.entity_settings[key])?.entity_id);}
  private async editState(key:string,start:boolean) {
    const sectionId=this.draft?.section.id;
    if(!await this.refreshCaps()||!this.draft||this.draft.section.id!==sectionId)return;
    const member=this.draft.section.entities.find(m=>m.entity_key===key);
    if(!member)return;
    let value=(start?member.start_state:member.end_state)!;
    const oldUnit=start?member.start_unit:member.end_unit,cap=this.cap(key);
    if(typeof value==='number'&&oldUnit&&cap?.unit&&oldUnit!==cap.unit&&['°C','°F'].includes(oldUnit)&&['°C','°F'].includes(cap.unit))value=cap.unit==='°F'?value*9/5+32:(value-32)*5/9;
    this.popup={kind:'state',key,start,value};
  }
  private async showNewDraft(draft:Draft){
    await this.updateComplete;
    if(!this.isConnected||this.draft!==draft||this.popup)return;
    const editor=this.shadowRoot?.querySelector<HTMLElement>('section.editing');
    const header=this.shadowRoot?.querySelector('header');
    if(!editor||!header)return;
    // Let the browser traverse HA's shadow roots and scroll containers. Avoid
    // animating behind the modal, even on dashboards with smooth scrolling.
    const inset=parseFloat(getComputedStyle(header).top)||0;
    const margin=inset+header.getBoundingClientRect().height+8;
    editor.style.scrollMarginTop=`${margin}px`;
    editor.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    // WebKit can position sticky content below the scroller's own padding.
    const overlap=header.getBoundingClientRect().bottom+8-editor.getBoundingClientRect().top;
    if(overlap>1){
      editor.style.scrollMarginTop=`${margin+overlap}px`;
      editor.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    }
    editor.style.removeProperty('scroll-margin-top');
    await this.addEntity();
  }
  private async addEntity() {
    const token=++this.discovery;
    const draft=this.draft;
    if(!draft||this.popup||!this.saved?.editable||this.busy)return;
    const pending:Popup={kind:'entities',loading:true,native:false,nativeArea:false,filters:allEntities(),query:''};
    this.error='';this.popup=pending;
    try {
      const [caps,native,nativeArea]=await Promise.all([
        this.hass.callWS<Capability[]>({type:'scheduling_manager/capabilities'}),
        nativePickerReady(this),nativeAreaReady(this,this.hass)
      ]);
      // Cancel and reopen can happen even while the same draft is active.
      if(token!==this.discovery||this.popup!==pending)return;
      if(!this.isConnected||this.draft!==draft||this.busy||!this.saved?.editable){this.popup=undefined;return;}
      this.caps=caps;
      this.popup={...pending,loading:false,native,nativeArea};
    } catch(error){
      if(token===this.discovery&&this.popup===pending){this.popup=undefined;this.fail(error);}
    }
  }
  private async applyPopup(event:Event) {
    event.preventDefault();const p=this.popup!;this.error='';
    if(p.kind==='global'){
      if(this.busy)return;
      // Compare to the opening snapshot, not a potentially newer subscription.
      // Changing only Language must never submit a stale policy to the server.
      if(!this.canSetPolicy||(p.settings.enforcement===p.original.enforcement&&p.settings.recovery===p.original.recovery)){
        this.popup=undefined;return;
      }
      if(await this.mutate({type:'scheduling_manager/set_settings',expected_revision:p.revision,...p.settings})&&this.popup===p)this.popup=undefined;
      return;
    }
    if(p.kind==='schedule'){
      Object.assign(this.draft!.section,p.settings);
      this.changed();this.popup=undefined;return;
    }
    if(p.kind==='activation-notice'){this.popup=undefined;return;}
    if(p.kind==='activation-start'){await this.setActivation(p.sectionId,true,p.minutes);return;}
    if(p.kind==='activation-config'){
      if(p.choice==='off')delete this.draft!.section.activate_now;
      else this.draft!.section.activate_now=p.choice==='prompt'?'prompt':Number(p.choice);
      this.changed();this.popup=undefined;return;
    }
    if(p.kind==='away'){
      if(!await this.away(true,p.mode==='until'?p.until:null))return;
    } else if(p.kind==='name') {
      if(!p.value.trim()){this.error=()=>this.t('enterName');return;}
      try {this.draft=begin(this.saved!.model,undefined,p.value.trim());}
      catch(error){this.fail(error);return;}
      this.openEditingCategory();
      this.popup=undefined;
      return this.showNewDraft(this.draft);
    } else if(p.kind==='category') {
      const name=p.choice==='new'?p.name.trim():p.choice.startsWith('category:')?p.choice.slice(9):null;
      if(p.choice==='new'&&!name){this.error=()=>this.t('enterCategory');return;}
      if(categoryKey(this.draft!.section)!==(name?`category:${name}`:'none')){
        this.draft!.section.category=name;this.draft!.display_position=this.orderPeers().length;
      }
      this.changed();
    } else if(p.kind==='filters') {
      this.filters=normalizeFilters(p.filters,filterOptions(this.saved!.model.schedules,this.saved!.locations,this.t));this.openEditingCategory();
    } else if(p.kind==='temperature') {
      const cap=this.cap(p.key);if(!cap||!validTemperature(p.value,cap)){this.error=()=>this.t('invalidTemp');return;}
      const value={value:p.value,unit:cap.unit!};
      const member=this.draft!.section.entities.find(m=>m.entity_key===p.key)!;
      if(p.target)member.target=value;else{
        member.setback=value;member.setback_shared=!!p.shared;
        if(p.shared)this.draft!.settings[p.key].setback=value;
      }
      this.changed();
    } else if(p.kind==='state') {
      const cap=this.cap(p.key);if(!cap||!validState(p.value,cap)){this.error=()=>this.t('invalidState');return;}
      const member=this.draft!.section.entities.find(m=>m.entity_key===p.key)!;
      if(p.start){member.start_state=p.value;if(cap.kind==='number')member.start_unit=cap.unit??'';}
      else {member.end_state=p.value;if(cap.kind==='number')member.end_unit=cap.unit??'';}
      this.changed();
    } else if(p.kind==='entities') {
      const cap=entityChoices(this.caps,this.draft!).find(c=>c.entity_id===p.selected);
      if(!cap||!this.saved?.editable||!selectable(cap,this.hass)||!matchesEntity(cap,this.hass,p.filters)){this.error=()=>this.t('chooseEntity');return;}
      const climate=cap.entity_id.startsWith('climate.');
      if(climate?(p.target===undefined||p.setback===undefined||!validTemperature(p.target,cap)||!validTemperature(p.setback,cap)):(!validState(p.start,cap)||!validState(p.end,cap))){this.error=()=>climate?this.t('invalidTemps'):this.t('invalidStates');return;}
      const existing=Object.entries(this.draft!.settings).find(([,s])=>s.entity_id===cap.entity_id);
      const key=existing?.[0]??uuid();
      this.draft!.settings[key]=existing?.[1]??{entity_id:cap.entity_id,registry_id:cap.registry_id,...(climate?{setback:{value:p.setback!,unit:cap.unit!}}:{})};
      if(climate&&p.shared)this.draft!.settings[key].setback={value:p.setback!,unit:cap.unit!};
      this.draft!.section.entities.push(climate?{entity_key:key,target:{value:p.target!,unit:cap.unit!},setback:{value:p.setback!,unit:cap.unit!},setback_shared:!!p.shared}:{entity_key:key,start_state:p.start!,end_state:p.end!,...(cap.kind==='number'?{start_unit:cap.unit??'',end_unit:cap.unit??''}:{})});this.changed();
    } else if(p.kind==='sub-disable') {
      if(p.disabled&&p.disableMode==='until'&&!p.until){this.error=()=>this.t('subDate');return;}
      delete p.sub.enabled;delete p.sub.disabled_until;
      if(p.disabled){p.sub.enabled=false;if(p.disableMode==='until')p.sub.disabled_until=p.until;}
      this.changed();
    } else if(p.kind==='band') {
      const start=parseTime(p.start);let end=parseTime(p.end);const sub=this.draft!.section.sub_schedules[this.draft!.selected];
      if(!p.end_dynamic&&Number.isInteger(end)){
        if(!p.start_dynamic&&Number.isInteger(start)&&end<start+5&&start<1440)end=Math.min(1440,start+5);
        // A solar minimum can be off the fixed five-minute grid. Retain an
        // Keep persisted end_* fields for compatibility; the UI calls this Stop.
        if(p.start_dynamic){const minutes=resolvedBand({id:'popup',start_minute:start,end_minute:end,start_dynamic:p.start_dynamic},this.solarFor(sub));if(minutes&&end<=minutes[0])end=Math.floor(end/5)*5;}
      }
      const band:Band={id:p.band?.id??uuid(),start_minute:start,end_minute:end,...(p.start_dynamic?{start_dynamic:{...p.start_dynamic}}:{}),...(p.end_dynamic?{end_dynamic:{...p.end_dynamic}}:{})};
      Object.assign(band,this.overrides(p.settings??{}));
      if(p.band?.one_off||(!p.band&&p.one_off))band.one_off=true;
      if(p.disabled&&!band.one_off){
        band.enabled=false;
        if(p.disableMode==='until'){
          if(!p.until){this.error=()=>this.t('bandDate');return;}
          band.disabled_until=p.until;
        }
      }
      const error=bandError(sub,start,end,p.band?.id,band);if(error){this.error=()=>bandError(sub,start,end,p.band?.id,band,this.t);return;}
      if(p.band){delete p.band.start_dynamic;delete p.band.end_dynamic;delete p.band.enabled;delete p.band.disabled_until;Object.assign(p.band,band);if(p.band.one_off_run)delete p.band.one_off_run.minutes;}
      else sub.bands.push(band);
      sub.bands.sort((a,b)=>a.start_minute-b.start_minute);this.changed();
    }
    this.popup=undefined;
  }
  private changeFilters(p:Extract<Popup,{kind:'entities'}>,filters:EntityFilters){
    if(this.popup!==p||!this.draft)return;
    const cap=entityChoices(this.caps,this.draft).find(c=>c.entity_id===p.selected);
    this.error='';
    if(p.selected&&(!cap||!matchesEntity(cap,this.hass,filters))){
      this.popup={kind:'entities',native:p.native,nativeArea:p.nativeArea,filters,query:p.query};
      this.error=()=>this.t('entityFilteredOut');
    }else this.popup={...p,filters};
  }
  private chooseEntity(p:Extract<Popup,{kind:'entities'}>,id:unknown) {
    if(this.popup!==p||!this.draft||!this.saved?.editable)return;
    const cap=entityChoices(this.caps,this.draft).find(c=>c.entity_id===id);
    const empty:typeof p={kind:'entities',native:p.native,nativeArea:p.nativeArea,filters:p.filters,query:p.query};
    this.error='';
    if(!cap||!selectable(cap,this.hass)||!matchesEntity(cap,this.hass,p.filters)){
      this.popup=empty;
      if(id)this.error=()=>this.t('chooseEntity');
      return;
    }
    if(p.selected===id)return;
    if(!cap.entity_id.startsWith('climate.')){
      let suggested:EntityState=cap.current??'';
      if(!validState(suggested,cap))suggested=cap.kind==='number'?(cap.min??0):(cap.options?.[0]??'');
      this.popup={...empty,selected:cap.entity_id,start:suggested,end:suggested};return;
    }
    const existing=Object.values(this.draft!.settings).find(s=>s.entity_id===cap.entity_id);
    const suggested=typeof cap.current==='number'&&validTemperature(cap.current,cap)?cap.current:cap.min!;
    let setback=existing?.setback?.value??suggested;
    if(existing?.setback&&existing.setback.unit!==cap.unit)setback=cap.unit==='°F'?setback*9/5+32:(setback-32)*5/9;
    this.popup={...empty,selected:cap.entity_id,target:suggested,setback,shared:false};
  }
  private sharingField(p:{shared?:boolean;value?:number;setback?:number},field:'value'|'setback',key?:string){
    return html`<div class="setback-sharing"><label class="filter-check"><input type="checkbox" aria-label=${this.t('share')} .checked=${!!p.shared} @change=${(event:Event)=>{
      p.shared=(event.target as HTMLInputElement).checked;
      if(p.shared&&key){
        const other=this.saved!.model.schedules.some(section=>section.id!==this.draft!.section.id&&section.entities.some(member=>member.entity_key===key&&member.setback_shared));
        const current=this.draft!.section.entities.find(member=>member.entity_key===key)?.setback_shared;
        const value=this.draft!.settings[key]?.setback,cap=this.cap(key);
        if(value&&(other||current)){p[field]=value.unit===cap?.unit?value.value:cap?.unit==='°F'?value.value*9/5+32:(value.value-32)*5/9;}
      }
      this.requestUpdate();
    }}>${this.t('share')}</label><small>${p.shared?this.t('sharedHelp'):this.t('localHelp')}</small></div>`;
  }
  private trashIcon(){return html`<svg class="trash-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>`;}
  private subName(sub?:Sub){return typeof sub?.name==='string'?sub.name.trim():'';}
  private subLabel(sub:Sub,index:number){const name=this.subName(sub);return `${index+1}${name?` · ${name}`:''}`;}
  private section(section:Section, editing:boolean) {
    const {t,days}=this.i18n;
    const draft=editing?this.draft!:undefined;
    const settings=draft?.settings??this.saved!.model.entity_settings;
    const selected=draft?.selected??section.sub_schedules.findIndex(s=>s.days.includes(this.clock.day));
    const sub=section.sub_schedules[selected];
    const subDisabled=!!sub&&bandDisabled(sub);
    const allDaysAssigned=new Set(section.sub_schedules.flatMap(schedule=>schedule.days)).size===7;
    const away=this.saved!.model.away&&section.away_enabled!==false;
    const enabled=section.enabled!==false;
    const canActivate=this.saved!.activation_allowed?.includes(section.id)??this.saved!.editable;
    const deadline=this.saved!.active_schedules?.[section.id]?undefined:this.saved!.activation_until?.[section.id];
    const countdown=deadline?activationCountdown(deadline,t):undefined;
    const duration=typeof section.activate_now==='number'?` (${t('minutes',{n:section.activate_now})})`:'';
    const activationLabel=t(editing?'manual':'activateNow')+duration;
    const preview=!editing&&this.peek?.sectionId===section.id?section.sub_schedules.find(schedule=>schedule.id===this.peek!.subId):undefined;
    const displayedSub=preview??sub;
    const displayedSubNumber=displayedSub?section.sub_schedules.indexOf(displayedSub)+1:undefined;
    const displayedSubLabel=displayedSub?this.subLabel(displayedSub,displayedSubNumber!-1):'';
    const viewStatus=!editing?(away?'away':!enabled?'disabled':!sub?'noSchedule':undefined):undefined;
    return html`<section class=${`${editing?'editing ':!enabled?'disabled-schedule ':''}${this.popup?.kind==='preview-subs'&&this.popup.sectionId===section.id?'preview-open ':''}${section.category?'has-category':''}`} aria-label=${section.name} ?inert=${editing&&this.busy}>
      ${editing&&!draft?.deleted?html`<div class="editor-order-controls" role="group" aria-label=${this.t('order')}><button aria-label=${this.t('up')} title=${this.t('upHint')} ?disabled=${(draft?.display_position??0)<=0} @click=${()=>this.moveSchedule(-1)}>↑</button><button aria-label=${this.t('down')} title=${this.t('downHint')} ?disabled=${(draft?.display_position??0)>=this.orderPeers().length} @click=${()=>this.moveSchedule(1)}>↓</button></div>`:nothing}
      ${section.category?html`<span class="category-watermark" aria-label=${t('categoryName',{name:section.category})}>${section.category}</span>`:nothing}
      <div class="schedule-panel">
      <div class="section-meta">
        <button class="name" ?disabled=${!editing} @click=${()=>{const name=prompt(this.t('rename'),section.name);if(name!==null){section.name=name;this.changed();}}}>${section.name}</button>
        ${!editing?html`<div class="tools">${section.activate_now!==undefined?html`<button class=${`activate-now ${countdown?'running':'disable'}`} ?disabled=${!canActivate||this.busy||!enabled||away} aria-pressed=${!!countdown} aria-label=${t('activateName',{name:section.name})} aria-description=${countdown?t('remaining',{time:countdown})+(canActivate?' '+t('endManual'):''):nothing} title=${!canActivate?this.t('denied'):!enabled?this.t('enableFirst'):away?this.t('suspended'):countdown?t('endHint',{time:countdown}):activationLabel} @click=${()=>this.toggleActivation(section)}>${countdown?html`<span>${countdown}</span>`:html`<ha-icon icon="mdi:lightning-bolt" aria-hidden="true"></ha-icon>`}</button>`:nothing}<button class=${enabled?'disable':'enable'} ?disabled=${!this.saved!.editable||this.busy} aria-label=${t(enabled?'disableName':'enableName',{name:section.name})} title=${enabled?this.t('disableHint'):this.t('enableHint')} @click=${()=>this.toggleSection(section)}>${enabled?this.t('disable'):this.t('enable')}</button>
          <button class="burger" ?disabled=${!this.saved!.editable||this.busy} aria-label=${t('edit',{name:section.name})}
            title=${t('edit',{name:section.name})} @click=${()=>this.edit(section)}><ha-icon icon="mdi:pencil" aria-hidden="true"></ha-icon></button></div>`:nothing}
      </div>
      ${section.entities.length>6?html`<div class="entity-scroll-controls"><span>${this.i18n.count('entities',section.entities.length)}</span><button aria-label=${t('scrollUp',{name:section.name})} @click=${(e:Event)=>this.scrollEntities(e,-1)}>↑</button><button aria-label=${t('scrollDown',{name:section.name})} @click=${(e:Event)=>this.scrollEntities(e,1)}>↓</button></div>`:nothing}
      <div class=${`entity-list ${section.entities.length>6?'overflowing':''}`} role="region" aria-label=${t('entities',{name:section.name})} tabindex=${section.entities.length>6?'0':'-1'}><div class="entities">${section.entities.map(member=>{
        const setting=settings[member.entity_key];const cap=this.caps.find(c=>c.entity_id===setting.entity_id);
        const liveState=this.hass.states[setting.entity_id];const available=!!liveState&&(liveState.state===undefined?!!cap?.available:!['unknown','unavailable'].includes(liveState.state));
        const temp=(value:Temperature,target:boolean)=>html`<button class=${target?'target':'setback'} ?disabled=${!editing} aria-label=${t('forEntity',{label:t(target?'target':member.setback_shared?'shared':'setback'),name:cap?.name??setting.entity_id})} @click=${()=>this.temperature(member.entity_key,target)}>${this.i18n.number(value.value)}<small>${value.unit}</small></button>`;
        const state=(value:EntityState,start:boolean)=>html`<button class=${start?'target':'setback'} ?disabled=${!editing} aria-label=${t('forEntity',{label:t(start?'startState':'stopState'),name:cap?.name??setting.entity_id})} @click=${()=>this.editState(member.entity_key,start)}>${this.i18n.state(value,setting.entity_id,this.saved!.timezone)}${start?member.start_unit?html`<small>${member.start_unit}</small>`:nothing:member.end_unit?html`<small>${member.end_unit}</small>`:nothing}</button>`;
        const climate=setting.entity_id.startsWith('climate.');
        return html`<div class="entity">${climate?temp(member.target!,true):state(member.start_state!,true)}<span title=${setting.entity_id}>${liveState?.attributes.friendly_name??cap?.name??setting.entity_id}${!available?html`<small>${t('cached')}</small>`:nothing}</span>${climate?temp(setbackFor(member,setting)!,false):state(member.end_state!,false)}${editing?html`<button class="trash-button entity-trash" aria-label=${t('remove',{name:setting.entity_id})} title=${t('removeEntity')} @click=${async()=>{if(await this.ask(()=>this.t('confirmEntity'))){section.entities=section.entities.filter(m=>m.entity_key!==member.entity_key);this.changed();}}}>${this.trashIcon()}</button>`:nothing}</div>`;
      })}</div></div>
      ${editing?html`<div class="edit-footer"><div class="edit-actions">
        <button class="add" title=${t('addEntity')} @click=${this.addEntity}>＋ ${t('entity')}</button>
        <button class=${section.away_enabled!==false?'selected':'disable'} title=${t(section.away_enabled!==false?'included':'excluded')}
          aria-label=${t('awayParticipation')} aria-pressed=${section.away_enabled!==false}
          @click=${()=>{section.away_enabled=section.away_enabled===false;this.changed();}}>${t(section.away_enabled!==false?'includedShort':'excludedShort')}</button>
        <div class="activation-actions">
          <button class=${section.activate_now!==undefined?'selected':'disable'} title=${activationLabel} aria-label=${activationLabel}
            aria-pressed=${section.activate_now!==undefined}
            @click=${()=>{this.error='';this.popup={kind:'activation-config',choice:String(section.activate_now??'prompt')};}}>${t('manualShort')}${duration}</button>
          ${this.settingsButton(section)}
        </div>
      </div><div class="edit-bottom"><button class="category-button" aria-label=${this.t('assign')} @click=${()=>{this.popup={kind:'category',choice:section.category?`category:${section.category}`:'none',name:''};}}>${section.category?t('categoryName',{name:section.category}):t('category')}</button><div class="tools"><button class="trash-button section-trash" aria-label=${this.t('removeSchedule')} title=${this.t('deleteSchedule')} @click=${async()=>{if(await this.ask(()=>this.t('confirmSchedule'))){this.draft!.deleted=true;this.changed();}}}>${this.trashIcon()}</button><button ?disabled=${this.busy} @click=${()=>this.discard()}>${this.t('cancel')}</button><button class="save" ?disabled=${this.busy||!!draftError(draft!,this.caps)} @click=${this.save}>${this.t('save')}</button></div></div></div>`:nothing}
      </div>
      <div class="timeline-region" data-preview-scope=${section.id}>
        ${!editing?html`<div class="view-days" role="list" aria-label=${this.t('scheduleDays')}>${days.map((label,day)=>{
          const owner=section.sub_schedules.find(schedule=>schedule.days.includes(day));
          if(!owner)return html`<span class="view-day unscheduled" role="listitem" aria-label=${t('noDay',{day:label})}>${label}</span>`;
          if(owner===sub)return html`<span role="listitem"><button class=${`view-day active ${bandDisabled(owner)?'disabled-day':''}`} aria-label=${t('currentDay',{day:label})+(bandDisabled(owner)?t('disabledSuffix'):'')} @click=${()=>this.previewDay(section,day)}>${label}</button></span>`;
          const previewed=owner===preview;
          return html`<span role="listitem"><button class=${`view-day inactive ${previewed?'previewed':''} ${bandDisabled(owner)?'disabled-day':''}`} aria-label=${t('previewDay',{day:label})+(bandDisabled(owner)?t('disabledSuffix'):'')} aria-pressed=${previewed} @click=${()=>this.previewDay(section,day)}>${label}</button></span>`;
        })}<span class="preview-selection" role="listitem" data-preview-chooser=${section.id}><span class="preview-size" aria-hidden="true">${section.sub_schedules.map((schedule,index)=>html`<span>${this.subLabel(schedule,index)}</span>`)}</span>${displayedSubNumber?html`<button class=${`view-sub-number ${preview?'preview':'current'} ${this.subName(displayedSub)?'named':''}`} aria-label=${t(preview?'chooseOther':'chooseCurrent',{name:displayedSubLabel})} aria-expanded=${this.popup?.kind==='preview-subs'&&this.popup.sectionId===section.id} title=${t('choosePreview')} @click=${()=>this.openPreviewChooser(section)}>${displayedSubLabel}</button>`:nothing}${this.popup?.kind==='preview-subs'&&this.popup.sectionId===section.id?this.previewChoices(section,displayedSub):nothing}</span></div>`:nothing}
        ${!editing&&!viewStatus&&displayedSub?.disabled_until&&bandDisabled(displayedSub)?html`<p class="sub-disabled-until">${t('disabledUntil',{date:awayUntilLabel(displayedSub.disabled_until,this.saved!.timezone,this.i18n.locale)})}</p>`:nothing}
        ${draft?.deleted?html`<p class="empty">${this.t('deleting')}</p>`:html`
          ${editing?html`<div class="days">${days.map((day,d)=>{const owner=section.sub_schedules.findIndex(s=>s.days.includes(d));const blocked=owner!==-1&&owner!==selected,locked=sub.bands.some(b=>b.one_off_run);return html`<button class=${sub.days.includes(d)?`selected ${bandDisabled(sub)?'disabled-day':''}`:''} ?disabled=${blocked||locked} title=${locked?this.t('readOnly'):blocked?t('assigned',{n:owner+1}):day} aria-pressed=${sub.days.includes(d)} @click=${()=>{sub.days=sub.days.includes(d)?sub.days.filter(v=>v!==d):[...sub.days,d];this.changed();}}>${day}</button>`;})}
            <select class="sub-selector" aria-label=${this.t('chooseSub')} .value=${String(selected)} @change=${(e:Event)=>{this.draft!.selected=Number((e.target as HTMLSelectElement).value);this.changed();}}>${section.sub_schedules.map((schedule,index)=>html`<option value=${String(index)} ?selected=${index===selected} title=${schedule.days.map(day=>days[day]).join(', ')||this.t('noDays')}>${this.subLabel(schedule,index)}</option>`)}</select>
            ${section.sub_schedules.length<7&&!allDaysAssigned?html`<button class="add" aria-label=${this.t('addSub')} title=${this.t('addSub')} @click=${()=>{section.sub_schedules.push(newSub());this.draft!.selected=section.sub_schedules.length-1;this.changed();}}>＋</button>`:nothing}
            <button class=${subDisabled?'enable':'disable'} aria-label=${t(subDisabled?'enableSub':'disableSub')} @click=${()=>{if(subDisabled){delete sub.enabled;delete sub.disabled_until;this.changed();}else{this.popup={kind:'sub-disable',sub,disabled:false,disableMode:sub.disabled_until?'until':'permanent',until:sub.disabled_until};}}}>${subDisabled?this.t('enable'):this.t('disable')}</button>
            ${section.sub_schedules.length>1?html`<button class="remove" aria-label=${this.t('deleteSub')} title=${this.t('deleteSub')} @click=${async()=>{if(await this.ask(()=>this.t('confirmSub'))){section.sub_schedules.splice(selected,1);this.draft!.selected=0;this.changed();}}}>${this.trashIcon()}</button>`:nothing}
          </div><label class="sub-name">${this.t('subOptional')}<input aria-label=${this.t('subName')} placeholder=${t('subNumber',{n:selected+1})} .value=${live(typeof sub.name==='string'?sub.name:'')} @input=${(e:Event)=>{sub.name=(e.target as HTMLInputElement).value;this.changed();}}></label>${away?html`<p>${this.t('awayPaused')}</p>`:!enabled?html`<p>${this.t('scheduleDisabled')}</p>`:nothing}`:nothing}
          ${viewStatus?html`<p class=${`empty ${viewStatus==='disabled'?'disabled-empty ':''}${preview?'peek-status':''}`}>${viewStatus==='disabled'?html`<span class="disabled-placeholder" aria-hidden="true">${this.t('disabled')}</span><span class="disabled-label">${this.t('disabled')}</span>`:t(viewStatus)}</p>`:nothing}
          ${viewStatus&&!preview?nothing:html`<div class=${`peek-timeline ${viewStatus?'status-preview':''}`}><hsm-timeline .t=${t} .sub=${viewStatus?this.emptyTimeline:sub!} .solarMinutes=${this.solarFor(editing?sub:undefined)} .previewSolarMinutes=${this.saved?.solar_times?.[solarDate(this.saved.timezone,this.peek?.day)]} .previewSub=${preview} .previewDay=${preview?days[this.peek!.day]:''} .edit=${editing} .minute=${this.clock.minute} .showCurrentTime=${false} @scroll=${this.syncTimelineScroll} @timeline-layout=${this.queueTimeLayout} @band-change=${()=>this.changed()} @band-add=${(e:CustomEvent)=>this.addBand(e.detail)} @band-delete=${(e:CustomEvent)=>this.removeBand(e.detail)} @band-edit=${(e:CustomEvent<Band>)=>this.editBand(e.detail)}></hsm-timeline></div>`}
          ${editing?html`<button class="add-band" ?disabled=${sub.bands.length>=10} @click=${()=>{this.popup={kind:'band',start:'12:00',end:'13:00'};}}>＋ ${t('addBand')}</button>`:nothing}
        `}
      </div>
    </section>`;
  }
  private measureEntityLists(){
    this.shadowRoot?.querySelectorAll<HTMLElement>('.entity-list.overflowing').forEach(list=>{
      const entities=Array.from(list.querySelectorAll<HTMLElement>('.entity')).slice(0,6);
      const grid=list.querySelector<HTMLElement>('.entities')!;
      const top=grid.getBoundingClientRect().top;
      const height=Math.ceil(Math.max(...entities.map(entity=>entity.getBoundingClientRect().bottom))-top);
      if(height>0&&list.style.maxHeight!==`${height}px`)list.style.maxHeight=`${height}px`;
    });
  }
  private positionDisabledLabels(){
    this.shadowRoot?.querySelectorAll<HTMLElement>('.disabled-label').forEach(label=>{
      const section=label.closest('section'),category=section?.querySelector('.category-watermark'),panel=section?.querySelector('.schedule-panel');
      const region=label.closest('.timeline-region'),status=label.parentElement;
      if(!region||!status)return;
      const regionRect=region.getBoundingClientRect(),labelHeight=label.getBoundingClientRect().height;
      if(!matchMedia('(max-width: 850px)').matches&&category){const rect=category.getBoundingClientRect();label.style.top=`${rect.top+rect.height/2-regionRect.top-labelHeight/2}px`;status.style.height='56px';}
    });
  }
  private scrollEntities(event:Event,direction:number){
    const list=(event.currentTarget as HTMLElement).closest('.schedule-panel')?.querySelector<HTMLElement>('.entity-list');
    list?.scrollBy({top:direction*list.clientHeight,behavior:'smooth'});
  }
  private toggleCategory(group:CategoryGroup){
    const next=new Set(this.collapsedCategories);
    if(next.has(group.key))next.delete(group.key);else{next.add(group.key);if(group.sections.some(section=>section.id===this.peek?.sectionId)){this.hidePeek();if(this.popup?.kind==='preview-subs')this.popup=undefined;}}
    this.collapsedCategories=next;
  }
  private setAllCategories(groups:CategoryGroup[],collapsed:boolean){
    this.hidePeek();if(this.popup?.kind==='preview-subs')this.popup=undefined;
    this.collapsedCategories=collapsed?new Set([...this.collapsedCategories,...groups.map(group=>group.key),...(this.saved?.model.schedules.map(categoryKey)??[])]):new Set();
  }
  private categoryView(group:CategoryGroup){
    const collapsed=this.collapsedCategories.has(group.key),id=`group-${encodeURIComponent(group.key)}`;
    return html`<div class="category-group" data-category=${group.key}><button class=${`category-heading ${group.active?'running':''}`} aria-label=${this.t(collapsed?'expand':'collapse',{name:group.name})} aria-expanded=${!collapsed} aria-controls=${id} @click=${()=>this.toggleCategory(group)}><span class="category-activity">${group.active?this.i18n.count('active',group.active):nothing}</span><span class="category-title">${group.name}</span><span class="category-arrow" aria-hidden="true"><svg class=${collapsed?'':'expanded'} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button><div id=${id} class="category-content" role="region" aria-label=${this.t('schedules',{name:group.name})} ?hidden=${collapsed}>${collapsed?nothing:repeat(group.sections,section=>section.id,section=>this.section(section,this.draft?.section.id===section.id))}</div></div>`;
  }
  private previewChoices(section:Section,displayed?:Sub){
    const {days}=this.i18n;
    const current=section.sub_schedules.find(sub=>sub.days.includes(this.clock.day));
    const options=section.sub_schedules.filter(sub=>sub!==displayed);
    return html`<div class="preview-options" role="group" aria-label=${this.t('preview')}>${options.map(sub=>html`<button type="button" class=${sub===current?'selected':''} @click=${()=>{this.popup=undefined;this.previewDay(section,sub.days[0]);}}>${this.subLabel(sub,section.sub_schedules.indexOf(sub))}<small>${sub===current?this.t('current')+' · ':''}${sub.days.map(day=>days[day]).join(', ')}</small></button>`)}${!options.length?html`<span>${this.t('noMore')}</span>`:nothing}</div>`;
  }
  private placePreviewOptions(){
    const menu=this.shadowRoot?.querySelector<HTMLElement>('.preview-options');
    const card=this.shadowRoot?.querySelector('ha-card');
    if(!menu||!card)return;
    const anchor=menu.parentElement!.getBoundingClientRect(),bounds=card.getBoundingClientRect();
    const left=Math.max(bounds.left+8,0),right=Math.min(bounds.right-8,window.innerWidth);
    menu.style.maxWidth=`${Math.max(0,Math.min(260,right-left))}px`;
    menu.style.minWidth='0';
    const width=menu.getBoundingClientRect().width;
    menu.style.left=`${Math.max(left,Math.min(anchor.left+4,right-width))-anchor.left}px`;
    const below=Math.min(bounds.bottom-8,window.innerHeight-8)-anchor.bottom-4;
    const above=anchor.top-Math.max(bounds.top+8,8)-4;
    const up=below<44&&above>below;
    const height=Math.max(0,Math.min(120,up?above:below));
    menu.style.maxHeight=`${height}px`;
    menu.style.top=up?`${-height-4}px`:`${anchor.height+4}px`;
  }
  private entityFilters(p:Extract<Popup,{kind:'entities'}>,pool:Capability[]){
    const {t,language,locale}=this.i18n;
    const {domains,areas}=filterChoices(pool,this.hass);
    const {domain,areaId}=p.filters;
    const names=domains.map(id=>({id,name:typeName(id,language)}));
    const rooms=areas.map(a=>({id:a.area_id,name:a.name}));
    const select=(field:keyof EntityFilters,label:string,all:string,items:typeof names)=>{
      const value=p.filters[field];
      return html`<label><span>${label}</span><select class=${field} aria-label=${label} ?disabled=${!items.length&&!value}
        @change=${(e:Event)=>this.changeFilters(p,{...p.filters,[field]:(e.target as HTMLSelectElement).value})}>
        <option value="" ?selected=${!value}>${all}</option>
        ${value&&!items.some(item=>item.id===value)?html`<option disabled selected value=${value}>${t('unavailable')}</option>`:nothing}
        ${items.sort((a,b)=>a.name.localeCompare(b.name,locale)).map(item=>html`<option value=${item.id} ?selected=${value===item.id}>${item.name}</option>`)}
      </select></label>`;
    };
    const allowed=new Set(rooms.map(a=>a.id));
    return html`<div class="entity-filters" role="group" aria-labelledby="filter-by">
      <strong id="filter-by">${t('filterBy')}</strong>
      ${p.nativeArea&&rooms.length&&(!areaId||allowed.has(areaId))?html`
        <div class="area-field"><span>${t('area')}</span>
        <ha-area-picker aria-label=${t('area')} .label=${areaId?'':t('allAreaChoices')} .value=${live(areaId||undefined)}
          .noAdd=${true} no-add .excludeAreas=${Object.keys(this.hass.areas??{}).filter(id=>!allowed.has(id))}
          @value-changed=${(e:CustomEvent<{value?:string}>)=>{
            e.stopPropagation();const id=e.detail.value??'';
            if(!id||allowed.has(id))this.changeFilters(p,{domain,areaId:id});else this.requestUpdate();
          }}></ha-area-picker></div>`:select('areaId',t('area'),t('allAreaChoices'),rooms)}
      ${select('domain',t('entityType'),t('allTypeChoices'),names)}
    </div>`;
  }
  private entityPicker(p:Extract<Popup,{kind:'entities'}>,choices:Capability[]){
    const {t}=this.i18n;
    const available=choices.filter(c=>selectable(c,this.hass));
    const empty=html`<p role="status">${t(p.filters.domain||p.filters.areaId?'noEntityMatches':'noEntities')}</p>`;
    const clear=p.selected?html`<button type="button" @click=${()=>this.chooseEntity(p,undefined)}>${t('clearEntity')}</button>`:nothing;
    if(p.native){
      // An empty allowlist must never turn into an unrestricted HA picker.
      if(!available.length)return html`${empty}${p.selected??nothing}${clear}`;
      return html`<ha-entity-picker aria-label=${t('entity')} .value=${live(p.selected)} ?data-empty=${!p.selected}
        .includeEntities=${available.map(c=>c.entity_id)} .allowCustomEntity=${false}
        .disabled=${this.busy||!this.saved?.editable} show-entity-id
        @value-changed=${(event:CustomEvent<{value?:string}>)=>{
          event.stopPropagation();this.chooseEntity(p,event.detail.value);
        }}></ha-entity-picker>`;
    }
    const query=p.query.trim().toLowerCase();
    const matches=choices.filter(c=>(c.name+' '+c.entity_id).toLowerCase().includes(query));
    return html`<label class="entity-search"><input aria-label=${t('searchEntities')} placeholder=${t('searchEntities')} .value=${p.query}
        @input=${(e:Event)=>{p.query=(e.target as HTMLInputElement).value;this.requestUpdate();}}></label>
      <div class="choices">${matches.map(c=>html`<button type="button" class=${p.selected===c.entity_id?'selected':''}
        aria-pressed=${p.selected===c.entity_id} ?disabled=${!selectable(c,this.hass)}
        @click=${()=>this.chooseEntity(p,c.entity_id)}>${c.name}<small>${c.entity_id}${!selectable(c,this.hass)?' · '+t('unavailable'):''}</small></button>`)}</div>
      ${!available.length?empty:nothing}${clear}`;
  }
  private popupView() {
    const {t,days}=this.i18n;
    const p=this.popup;if(!p||p.kind==='preview-subs')return nothing;
    const pool=p.kind==='entities'?entityChoices(this.caps,this.draft!):[];
    const choices=p.kind==='entities'?pool.filter(c=>matchesEntity(c,this.hass,p.filters)):[];
    const cap=p.kind==='temperature'||p.kind==='state'?this.cap(p.key):p.kind==='entities'?choices.find(c=>c.entity_id===p.selected):undefined;
    const focusHeading=p.kind==='entities'&&(p.native||p.loading);
    const cannotApply=p.kind==='entities'&&(!this.saved?.editable||!selectable(cap,this.hass));
    const numeric=(label:string,key:'value'|'target'|'setback',value:number|undefined,disabled=false)=>html`<label>${label} ${cap?.unit??''}<input aria-label=${label} type="number" required min=${cap?.min??''} max=${cap?.max??''} step=${cap?.step??'any'} .value=${live(String(value??''))} ?disabled=${disabled} @input=${(e:Event)=>{(p as any)[key]=Number((e.target as HTMLInputElement).value);}}></label>`;
    const stateField=(label:string,value:EntityState|undefined,set:(v:EntityState)=>void)=>{
      if(cap?.kind==='number')return html`<label>${label} ${cap.unit??''}<input aria-label=${label} type="number" required min=${cap.min??''} max=${cap.max??''} step=${cap.step??'any'} .value=${String(value??'')} @input=${(e:Event)=>set(Number((e.target as HTMLInputElement).value))}></label>`;
      let displayed=String(value??'');
      if(cap?.kind==='datetime'){
        displayed=displayed.replace(' ','T');
        if(/(?:Z|[+-]\d{2}:\d{2})$/.test(displayed)&&Number.isFinite(Date.parse(displayed))){
          const parts=new Intl.DateTimeFormat('en-CA',{timeZone:this.saved?.timezone??'UTC',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(displayed));
          const part=(type:string)=>parts.find(p=>p.type===type)?.value??'';
          displayed=`${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}`;
        }
      }
      if(['text','date','time','datetime'].includes(cap?.kind??''))return html`<label>${label}<input aria-label=${label} type=${cap?.kind==='datetime'?'datetime-local':cap?.kind??'text'} step="1" ?required=${cap?.kind!=='text'||(cap.min_length??0)>0} minlength=${cap?.min_length??0} maxlength=${cap?.max_length??255} pattern=${cap?.pattern??'.*'} .value=${displayed} @input=${(e:Event)=>set((e.target as HTMLInputElement).value)}></label>`;
      return html`<label>${label}<select aria-label=${label} required .value=${String(value??'')} @change=${(e:Event)=>set((e.target as HTMLSelectElement).value)}><option value="" disabled ?selected=${value===undefined}>${this.t('choose')}</option>${(cap?.options??[]).map(option=>html`<option value=${option} ?selected=${option===value}>${option?this.i18n.state(option,cap!.entity_id):t('blank')}</option>`)}</select></label>`;
    };
    const previewSub=this.draft?.section.sub_schedules[this.draft.selected];
    const previewDate=solarDate(this.saved?.timezone??'UTC',previewSub&&!previewSub.days.includes(this.clock.day)?previewSub.days[0]:undefined);
    const resolved=p.kind==='band'&&validDynamic(p.start_dynamic)&&validDynamic(p.end_dynamic)?resolvedBand({id:'popup-preview',start_minute:parseTime(p.start),end_minute:parseTime(p.end),start_dynamic:p.start_dynamic,end_dynamic:p.end_dynamic},this.solarFor(previewSub)):undefined;
    const endMinimum=p.kind==='band'&&!p.end_dynamic&&resolved&&Number.isFinite(resolved[0])?Math.min(1440,resolved[0]+(p.start_dynamic?0:5)):undefined;
    const displayedStop=resolved&&Number.isFinite(resolved[1])?Math.max(resolved[1],endMinimum??0):undefined;
    const fixedTime=(endpoint:'start'|'end',label:string)=>{
      if(p.kind!=='band')return nothing;
      const value=endpoint==='end'&&displayedStop!==undefined?time(displayedStop):p[endpoint];
      const [hour,minute]=value.split(':').map(Number);
      const minutes=Array.from({length:12},(_,i)=>i*5);
      if(endpoint==='end'&&hour===23)minutes.push(59);
      if(!minutes.includes(minute))minutes.push(minute);
      minutes.sort((a,b)=>a-b);
      const pad=(n:number)=>String(n).padStart(2,'0');
      const change=(part:'hour'|'minute',event:Event)=>{
        const chosen=Number((event.target as HTMLSelectElement).value);
        const h=part==='hour'?chosen:hour;
        const m=part==='minute'?chosen:Math.floor(minute/5)*5;
        const requested=parseTime(`${pad(h)}:${pad(m)}`);
        // Keep the requested anchor; the live selectors display its resolved
        // clamp, including off-grid solar minima, until the popup is applied.
        p[endpoint]=time(requested);
        this.requestUpdate();
      };
      return html`<div class="fixed-time" role="group" aria-label=${t('time',{label})}><select aria-label=${t('hour',{label})} .value=${live(pad(hour))} @change=${(e:Event)=>change('hour',e)}>${Array.from({length:24},(_,h)=>html`<option value=${pad(h)} ?selected=${h===hour}>${pad(h)}</option>`)}</select><span aria-hidden="true">:</span><select aria-label=${t('minute',{label})} .value=${live(pad(minute))} @change=${(e:Event)=>change('minute',e)}>${minutes.map(m=>html`<option value=${pad(m)} ?selected=${m===minute}>${pad(m)}</option>`)}</select></div>`;
    };
    const activationTitle=p.kind==='global'?this.t('settings'):p.kind==='schedule'?this.t('scheduleSettings'):p.kind==='band'?this.t('band'):p.kind==='activation-config'?this.t('manual'):p.kind==='activation-start'||p.kind==='activation-notice'?this.t('activateNow'):undefined;
    return html`<div class="backdrop"><div class=${`dialog popup-${p.kind}`} role="dialog" aria-modal="true" aria-label=${activationTitle??(p.kind==='away'?t('awayMode'):p.kind==='entities'?t('addEntity'):t('editor'))} @keydown=${(e:KeyboardEvent)=>{
      if(e.defaultPrevented)return;
      // HA owns navigation inside its field, popover and mobile bottom sheet.
      if(e.target instanceof HTMLElement&&e.target.matches('ha-entity-picker,ha-area-picker')&&e.key==='Tab')return;
      if(e.key==='Escape'&&!this.busy)this.popup=undefined;
      if(e.key!=='Tab')return;
      const controls=Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('h3[tabindex="0"],button:not(:disabled),input:not(:disabled),select:not(:disabled)')).filter(node=>!(node instanceof HTMLInputElement&&node.type==='radio'&&!node.checked));
      const index=controls.indexOf(this.shadowRoot!.activeElement as HTMLElement);
      if(index<0||(e.shiftKey?index===0:index===controls.length-1)){
        controls.at(e.shiftKey?-1:0)?.focus();e.preventDefault();
      }
    }}><form @submit=${this.applyPopup}>
      <h3 tabindex=${focusHeading?'0':p.kind==='global'?'-1':nothing}>${p.kind==='entities'?html`<ha-icon icon="mdi:plus-circle-outline" aria-hidden="true"></ha-icon>${t('addEntity')}`:activationTitle??(p.kind==='name'?t('newSchedule'):p.kind==='temperature'?t('temperature'):p.kind==='state'?t('state'):p.kind==='band'?t('band'):p.kind==='category'?t('scheduleCategory'):p.kind==='filters'?t('filters'):p.kind==='away'?t('awayMode'):t('subs'))}</h3>
      ${p.kind==='global'?this.languageField():nothing}
      ${p.kind==='schedule'||(p.kind==='global'&&this.canSetPolicy)?policyFields(p.kind,p.settings,()=>this.requestUpdate(),t):nothing}
      ${p.kind==='activation-notice'?html`<p>${t('alreadyActive')}</p>`:nothing}
      ${p.kind==='activation-config'||p.kind==='activation-start'?html`<label>${p.kind==='activation-config'?t('duration'):t('activateFor')}<select ?disabled=${this.busy} .value=${live(String(p.kind==='activation-config'?p.choice:p.minutes))} @change=${(e:Event)=>{const value=(e.target as HTMLSelectElement).value;if(p.kind==='activation-config')p.choice=value;else p.minutes=Number(value);}}>
        ${p.kind==='activation-config'?html`<option value="off" ?selected=${p.choice==='off'}>${t('off')}</option><option value="prompt" ?selected=${p.choice==='prompt'}>${t('prompt')}</option>`:nothing}
        ${activationDurations.map(minutes=>html`<option value=${minutes} ?selected=${p.kind==='activation-config'?p.choice===String(minutes):p.minutes===minutes}>${t('minutes',{n:minutes})}</option>`)}
      </select></label>`:nothing}
      ${p.kind==='away'?html`<p class="away-help">${this.t('awayHelp')}</p><label class=${`away-choice ${p.mode==='now'?'chosen':''}`}><input type="radio" name="away-duration" aria-label=${this.t('awayNow')} .checked=${p.mode==='now'} @change=${()=>{p.mode='now';this.requestUpdate();}}><span><strong>${this.t('now')}</strong><small>${this.t('untilOff')}</small></span></label><label class=${`away-choice ${p.mode==='until'?'chosen':''}`}><input type="radio" name="away-duration" aria-label=${this.t('awayUntil')} .checked=${p.mode==='until'} @change=${()=>{p.mode='until';this.requestUpdate();}}><span><strong>${this.t('until')}</strong><small>${this.t('autoReturn')}</small></span></label>${p.mode==='until'?html`<label>${this.t('returnTime')}<input aria-label=${this.t('awayReturn')} required type="datetime-local" step="60" min=${localDateTime(this.saved!.timezone,new Date(Date.now()+60000))} .value=${live(p.until)} @input=${(e:Event)=>{p.until=(e.target as HTMLInputElement).value;}}></label><p class="away-timezone">${t('timezone',{zone:this.saved!.timezone})}</p>`:nothing}${this.saved!.model.away?html`<button type="button" class="away-off" ?disabled=${this.busy} @click=${async()=>{if(await this.away(false))this.popup=undefined;}}>${this.t('turnOff')}</button>`:nothing}`:nothing}
      ${p.kind==='name'?html`<label><span>${t('name')}</span><input autofocus required aria-label=${t('scheduleName')} .value=${p.value} @input=${(e:Event)=>{p.value=(e.target as HTMLInputElement).value;}}></label>`:nothing}
      ${p.kind==='temperature'?html`${numeric(p.target?this.t('target'):p.shared?this.t('shared'):this.t('setback'),'value',p.value)}${!p.target?this.sharingField(p,'value',p.key):nothing}<p>${t('range',{min:this.i18n.number(cap?.min),max:this.i18n.number(cap?.max),step:this.i18n.number(cap?.step)})}</p>`:nothing}
      ${p.kind==='state'?stateField(p.start?this.t('startState'):this.t('stopState'),p.value,v=>{p.value=v;}):nothing}
      ${p.kind==='entities'?p.loading?html`<p role="status">${t('loadingEntities')}</p>`:html`${this.entityPicker(p,choices)}${this.entityFilters(p,pool)}
        ${p.selected&&cannotApply?html`<p role="status">${t('unavailable')}</p>`:nothing}
        ${cap?cap.entity_id.startsWith('climate.')?html`
          ${numeric(t('target'),'target',p.target)}${numeric(p.shared?t('shared'):t('setback'),'setback',p.setback)}
          ${this.sharingField(p,'setback',Object.entries(this.draft!.settings).find(([,setting])=>setting.entity_id===cap.entity_id)?.[0])}`
          :html`${stateField(t('startState'),p.start,v=>{p.start=v;})}${stateField(t('stopState'),p.end,v=>{p.end=v;})}`:nothing}`:nothing}
      ${p.kind==='band'?html`${p.reason?html`<p>${t('shorter')}</p>`:nothing}${p.band?.one_off?html`<p class="one-off-details"><ha-icon icon="mdi:calendar-clock" aria-hidden="true"></ha-icon><strong>${this.t('once')}</strong></p>`:nothing}<fieldset><div class="band-times">${(['start','end'] as const).map(endpoint=>{
        const label=endpoint==='start'?this.t('start'):this.t('stop'),field=`${endpoint}_dynamic` as const,dynamic=p[field];
        const minute=endpoint==='start'?resolved?.[0]:displayedStop;
        const predicted=predictedMinute(dynamic,this.solarFor(previewSub));
        const prediction=predicted===undefined?this.t('unavailable'):`${time((predicted%1440+1440)%1440)} *${predicted<0?' '+t('before'):predicted>=1440?' '+t('after'):''}`;
        const requested=dynamic?predicted:parseTime(p[endpoint]);
        const changed=(p.start_dynamic||p.end_dynamic)&&requested!==undefined&&minute!==undefined&&Number.isFinite(minute)&&minute!==requested;
        const matchesStart=endpoint==='end'&&changed&&resolved&&Math.max(0,Math.min(1440,requested!))<resolved[0];
        return html`<div class="band-endpoint">
          <label>${label}${dynamic?html`<select aria-label=${t('solarLabel',{label})} .value=${dynamic.event} @change=${(e:Event)=>{dynamic.event=(e.target as HTMLSelectElement).value;this.requestUpdate();}}>${solarEvents.map(event=>html`<option value=${event} ?selected=${dynamic.event===event}>${t(event)}</option>`)}</select>`:fixedTime(endpoint,label)}</label>
          <label class="filter-check"><input type="checkbox" aria-label=${t('solarLabel',{label})} .checked=${!!dynamic} @change=${(e:Event)=>{p[field]=(e.target as HTMLInputElement).checked?{event:endpoint==='start'?'sunrise':'sunset',offset:0}:undefined;this.requestUpdate();}}>${this.t('solar')}</label>
          ${dynamic?html`<label>${this.t('offset')}<input aria-label=${t('offsetLabel',{label})} type="number" required min="-300" max="300" step="1" .value=${String(dynamic.offset)} @input=${(e:Event)=>{dynamic.offset=Number((e.target as HTMLInputElement).value);this.requestUpdate();}}></label><output class="endpoint-preview" aria-label=${t('resolved',{label})} aria-live="polite">${prediction}</output>`:nothing}
          ${changed?html`<output class="endpoint-clamp" aria-label=${t('bandTimeLabel',{label})} aria-live="polite">${t('bandTime',{time:time(minute!)})}${dynamic?' *':''}</output>${matchesStart?html`<small class="endpoint-clamp">${this.t('matches')}</small>`:nothing}`:nothing}
        </div>`;
      })}</div>${p.start_dynamic||p.end_dynamic?html`<p class="band-preview-date">${t('timesFor',{date:this.i18n.date(previewDate)})}</p>`:nothing}<p class="band-help">${this.t('bandHelp')}</p>
      ${!(p.band?.one_off||p.one_off)?html`<label>${this.t('bandStatus')}<select aria-label=${this.t('bandStatus')} .value=${p.disabled?'disabled':'enabled'} @change=${(e:Event)=>{p.disabled=(e.target as HTMLSelectElement).value==='disabled';this.requestUpdate();}}><option value="enabled">${this.t('enabled')}</option><option value="disabled">${this.t('disabled')}</option></select></label>
      ${p.disabled?html`<label>${this.t('disableFor')}<select aria-label=${this.t('disableFor')} .value=${p.disableMode??'permanent'} @change=${(e:Event)=>{p.disableMode=(e.target as HTMLSelectElement).value as 'permanent'|'until';this.requestUpdate();}}><option value="permanent">${this.t('permanent')}</option><option value="until">${this.t('until')}</option></select></label>
      ${p.disableMode==='until'?html`<label>${this.t('reenable')}<input aria-label=${this.t('reenable')} type="datetime-local" .value=${p.until?(p.until.includes('+')||p.until.endsWith('Z')?localDateTime(this.saved!.timezone,new Date(p.until)):p.until):''} min=${localDateTime(this.saved!.timezone)} @input=${(e:Event)=>{p.until=(e.target as HTMLInputElement).value;}}></label>`:nothing}`:nothing}
      <p>${this.t('bandStatusHelp')}</p>`:nothing}</fieldset>
      ${policyFields('band',p.settings??={},()=>this.requestUpdate(),t)}
      ${recurrence(!!(p.band?.one_off||p.one_off),!!p.band,once=>{p.one_off=once;if(once)p.disabled=false;this.requestUpdate();},t)}`:nothing}
      ${p.kind==='sub-disable'?html`<label>${t('subStatus')}<select aria-label=${t('subStatus')} .value=${!p.disabled?'enabled':p.disableMode} @change=${(e:Event)=>{const value=(e.target as HTMLSelectElement).value;p.disabled=value!=='enabled';p.disableMode=value==='until'?'until':'permanent';this.requestUpdate();}}><option value="enabled">${t('enabled')}</option><option value="permanent">${t('permanently')}</option><option value="until">${t('timedDisable')}</option></select></label>${p.disabled&&p.disableMode==='until'?html`<label>${t('reenable')}<input aria-label=${t('reenable')} required type="datetime-local" .value=${p.until?(p.until.includes('+')||p.until.endsWith('Z')?localDateTime(this.saved!.timezone,new Date(p.until)):p.until):''} min=${localDateTime(this.saved!.timezone)} @input=${(e:Event)=>{p.until=(e.target as HTMLInputElement).value;}}></label><p>${t('timezone',{zone:this.saved!.timezone})}</p>`:nothing}<p>${t('subHelp')}</p>`:nothing}
      ${p.kind==='subs'?html`<div class="choices">${this.draft!.section.sub_schedules.map((sub,i)=>html`<button type="button" class=${i===this.draft!.selected?'selected':''} @click=${()=>{this.draft!.selected=i;this.changed();this.popup=undefined;}}>${this.subLabel(sub,i)}: ${sub.days.map(d=>days[d]).join(', ')||this.t('noDays')}</button>`)}</div>`:nothing}
      ${p.kind==='category'?html`<label>${this.t('category')}<select aria-label=${this.t('category')} .value=${p.choice} @change=${(e:Event)=>{this.popup={...p,choice:(e.target as HTMLSelectElement).value};}}><option value="none" ?selected=${p.choice==='none'}>${this.t('unassigned')}</option>${categories([...this.saved!.model.schedules,this.draft!.section]).map(name=>html`<option value=${`category:${name}`} ?selected=${p.choice===`category:${name}`}>${name}</option>`)}<option value="new" ?selected=${p.choice==='new'}>${this.t('createCategory')}</option></select></label>${p.choice==='new'?html`<label>${this.t('newCategory')}<input aria-label=${this.t('newCategory')} required .value=${p.name} @input=${(e:Event)=>{p.name=(e.target as HTMLInputElement).value;}}></label>`:nothing}`:nothing}
      ${p.kind==='filters'?this.filterFields(p):nothing}
      ${p.kind==='away'&&this.awayAction?html`<p role="status" class="away-progress">${this.awayAction==='on'?this.t('settingAway'):this.t('resuming')}</p>`:nothing}${this.error?html`<p role="alert" class="error">${this.error()}</p>`:nothing}<div class="popup-actions"><div class="tools">${p.kind==='activation-notice'||(p.kind==='global'&&!this.canSetPolicy)?nothing:html`<button type="button" ?disabled=${this.busy} @click=${()=>{this.popup=undefined;this.error='';}}>${this.t('cancel')}</button>`}<button class="save" type="submit" ?disabled=${this.busy||cannotApply}>${p.kind==='name'||p.kind==='entities'?t('add'):p.kind==='global'?this.canSetPolicy?this.t('save'):this.t('done'):p.kind==='activation-notice'?this.t('ok'):p.kind==='activation-start'?this.t('activate'):p.kind==='subs'?this.t('done'):p.kind==='away'?this.saved!.model.away?this.t('updateAway'):this.t('enableAway'):this.t('apply')}</button></div>${p.kind==='band'&&p.band?html`<button type="button" class="trash-button popup-trash" aria-label=${this.t('deleteBand')} title=${this.t('deleteBand')} @click=${async()=>{if(await this.removeBand(p.band!))this.popup=undefined;}}>${this.trashIcon()}</button>`:nothing}</div>
    </form></div></div>`;
  }
  private filterFields(p:Extract<Popup,{kind:'filters'}>){
    const options=filterOptions(this.saved!.model.schedules,this.saved!.locations,this.t);
    return (['categories','areas','floors','activity'] as const).map(key=>{
      const title=this.t(key);
      const values=options[key],selected=p.filters[key]??values.map(value=>value.value);
      const change=(option:FilterOption,checked:boolean)=>{p.filters[key]=checked?[...selected,option.value]:selected.filter(value=>value!==option.value);this.requestUpdate();};
      return html`<fieldset class="filter-options" data-filter=${key}><legend>${title}</legend><label class="filter-check"><input type="checkbox" aria-label=${this.t(({categories:'allCategories',areas:'allAreas',floors:'allFloors',activity:'allActivity'} as const)[key])} .checked=${selected.length===values.length} .indeterminate=${selected.length>0&&selected.length<values.length} @change=${(e:Event)=>{p.filters[key]=(e.target as HTMLInputElement).checked?values.map(value=>value.value):[];this.requestUpdate();}}>${this.t('selectAll')}</label>${values.map(option=>html`<label class="filter-check"><input type="checkbox" aria-label=${option.label} .checked=${selected.includes(option.value)} @change=${(e:Event)=>change(option,(e.target as HTMLInputElement).checked)}>${option.label}</label>`)}</fieldset>`;
    });
  }
  protected updated(changes:Map<string,unknown>) {
    if(changes.has('i18n')){this.previewLayout();this.queueTimeLayout();}
    if(changes.has('saved'))this.armActivationCountdown();
    if(changes.has('draft'))this.shadowRoot?.querySelectorAll<LitElement>('hsm-timeline').forEach(t=>t.requestUpdate());
    if(changes.has('popup')){
      if(this.popup){
        if(!changes.get('popup')){
          // Tapping a button in WebKit need not give it focus before the dialog opens.
          const trigger=this.popup.kind==='global'?'.settings-cog':this.popup.kind==='schedule'?'.schedule-settings':this.popup.kind==='entities'?'.edit-actions .add':undefined;
          this.popupTrigger=trigger?this.shadowRoot?.querySelector<HTMLElement>(trigger)??undefined:this.shadowRoot?.activeElement as HTMLElement;
        }
        this.previewLayout();
        // iOS opens a native picker when a tap on the cog focuses a select.
        if(this.popup.kind==='global')this.shadowRoot?.querySelector<HTMLElement>('.popup-global h3')?.focus({preventScroll:true});
        else if(this.popup.kind==='entities'){
          const previous=changes.get('popup') as Popup|undefined;
          if(!previous)this.shadowRoot?.querySelector<HTMLElement>('.popup-entities h3')?.focus({preventScroll:true});
          else if(previous.kind==='entities'&&previous.loading&&!this.popup.native&&!this.shadowRoot?.activeElement?.matches('button'))
            this.shadowRoot?.querySelector<HTMLElement>('.popup-entities input,.popup-entities select:enabled,.popup-entities button:enabled')?.focus({preventScroll:true});
        }else this.shadowRoot?.querySelector<HTMLElement>('.dialog input:not([type="radio"]),.dialog input[type="radio"]:checked,.dialog select,.dialog button')?.focus();
      }else{
        this.popupTrigger?.focus({preventScroll:true});this.popupTrigger=undefined;
      }
    }
    if(changes.has('confirmation')&&this.confirmation)this.shadowRoot?.querySelector<HTMLElement>('.confirm button')?.focus();
    if(this.popup?.kind==='preview-subs')this.placePreviewOptions();
    if(this.peek){const section=this.saved?.model.schedules.find(schedule=>schedule.id===this.peek!.sectionId);const target=section?.sub_schedules.find(schedule=>schedule.id===this.peek!.subId);if(!target?.days.includes(this.peek.day)||target.days.includes(this.clock.day)||!this.shadowRoot?.querySelector(`[data-preview-scope="${this.peek.sectionId}"]`))this.hidePeek();}
    if(changes.has('saved')||changes.has('draft')||changes.has('clock')||changes.has('filters')||changes.has('collapsedCategories')||changes.has('peek')||changes.has('popup'))this.queueTimeLayout();
  }
  render() {
    const {t,locale,weekdays}=this.i18n;
    if(!this.saved)return html`<ha-card lang=${locale}><p>${this.t('loading')}</p>${this.connectionMessage?html`<p role="status">${this.connectionMessage()}</p>`:nothing}${this.error?html`<p role="alert">${this.error()}</p>`:nothing}</ha-card>`;
    const title=viewTitle(this);
    const options=filterOptions(this.saved.model.schedules,this.saved.locations,t);
    const filters=normalizeFilters(this.filters,options),filtered=isFiltered(filters);
    const displayed=this.saved.model.schedules.map(section=>this.draft?.section.id===section.id?this.draft.section:section);
    if(this.draft?.isNew)displayed.push(this.draft.section);
    const sections=visibleSchedules(displayed,filters,this.saved.locations,this.saved.active_schedules,this.draft?.section.id);
    const ordered=categoryGroups(displayed,this.saved.active_schedules,this.draft?{id:this.draft.section.id,position:this.draft.display_position??0}:undefined,t);
    const visibleIds=new Set(sections.map(section=>section.id));
    const groups=ordered.map(group=>{const shown=group.sections.filter(section=>visibleIds.has(section.id));return {...group,sections:shown,active:shown.filter(section=>this.saved!.active_schedules?.[section.id]).length};}).filter(group=>group.sections.length);
    const showAll=groups.every(group=>this.collapsedCategories.has(group.key));
    const returnLabel=this.saved.model.away_until?awayUntilLabel(this.saved.model.away_until,this.saved.timezone,locale):'';
    return html`<ha-card lang=${locale}><header><div class="header-heading">${title?html`<h2>${title}</h2>`:nothing}<div class="day-box">${weekdays[this.clock.day]}</div></div><span class="header-space" aria-hidden="true"></span><div class="category-controls"><button aria-label=${t(showAll?'showCategories':'hideCategories')} ?disabled=${!groups.length} @click=${()=>this.setAllCategories(groups,!showAll)}>${showAll?this.t('showAll'):this.t('hideAll')}</button></div><div class=${`filter-controls ${filtered?'filtered':''}`}>${filtered?html`<button class="remove clear-filter" aria-label=${this.t('clear')} @click=${()=>{this.filters=allFilters();}}>✕</button>`:nothing}<button class=${filtered?'selected':''} aria-label=${this.t('filters')} aria-pressed=${filtered} @click=${()=>{this.popup={kind:'filters',filters:Object.fromEntries(Object.entries(options).map(([key,values])=>[key,[...(filters[key as keyof ScheduleFilters]??values.map(value=>value.value))]])) as unknown as ScheduleFilters};}}>☷ ${this.t('filter')}</button></div><button ?disabled=${!this.saved.editable||this.busy} @click=${async()=>{if(await this.discard())this.popup={kind:'name',value:''};}}>＋ ${this.t('schedule')}</button>
      <div class="away-control"><button class=${this.saved.model.away?'selected':'away'} aria-pressed=${this.saved.model.away} ?disabled=${!this.saved.editable||this.busy} title=${this.saved.model.away?returnLabel?t('awayUntilDate',{date:returnLabel}):this.t('awayIndefinite'):this.t('setAway')} @click=${this.openAway}>${this.t('away')}</button>
        ${this.settingsButton()}
        ${returnLabel?html`<span class="away-return">${t('untilDate',{date:returnLabel})}</span>`:nothing}</div></header>
      ${this.connectionMessage?html`<p role="status">${this.connectionMessage()}</p>`:nothing}
      ${this.cardUpdateNotice()}
      ${this.saved.editable?Object.entries(this.saved.replacements??{}).map(([key,replacement])=>html`<p class="error" role="alert">${this.saved!.model.entity_settings[key].entity_id}: ${t('replacement')} <button ?disabled=${this.busy||!!this.draft} @click=${()=>this.rebind(key,replacement)}>${t('rebind')}</button></p>`):nothing}
      ${this.error&&!this.popup?html`<p class="error" role="alert">${this.error()}</p>`:nothing}
      ${this.saved.storage_error?html`<p class="error" role="alert">${t('storage',{error:t('unconfirmed')})}</p>`:nothing}
      ${this.saved.applying?html`<p class="device-progress" role="status">${this.t('updating')}</p>`:nothing}
      ${this.draft&&this.draft.revision!==this.saved.model.revision?html`<p class="error" role="alert">${this.t('stale')}</p>`:nothing}
      ${groups.map(group=>this.categoryView(group))}
      ${!this.saved.model.schedules.length&&!this.draft?html`<p class="empty">${this.t('empty')}</p>`:nothing}
      ${this.saved.model.schedules.length&&!sections.length&&!this.draft?html`<p class="empty">${this.t('noMatch')}</p>`:nothing}
      ${this.sharedTime?html`<div class="shared-time" role="img" aria-label=${t('currentTime',{time:time(this.clock.minute)})} style=${`left:${this.sharedTime.left}px;top:${this.sharedTime.top}px;height:${this.sharedTime.height}px`}><span class="shared-time-label">${time(this.clock.minute)}</span><span class="shared-time-line"></span></div>`:nothing}
      ${this.draft&&draftError(this.draft,this.caps,t)?html`<p class="hint validation" role="status">${draftError(this.draft,this.caps,t)}</p>`:nothing}
      ${Object.values(this.saved.status).map(s=>html`<p class="error" role="status">${s.entity_id}: ${this.i18n.feedback(s.message)}</p>`)}
      ${this.popupView()}
      ${this.confirmation?html`<div class="backdrop"><div class="dialog confirm" role="alertdialog" aria-modal="true" aria-label=${this.t('confirm')} @keydown=${(e:KeyboardEvent)=>{if(e.key==='Escape'){this.confirmation?.resolve(false);this.confirmation=undefined;}if(e.key==='Tab'){const controls=this.shadowRoot!.querySelectorAll<HTMLElement>('.confirm button');const at=Array.from(controls).indexOf(this.shadowRoot!.activeElement as HTMLElement);controls[(at+1)%2]?.focus();e.preventDefault();}}}><p>${this.confirmation.message()}</p><div class="tools"><button @click=${()=>{this.confirmation?.resolve(false);this.confirmation=undefined;}}>${this.t('no')}</button><button class="remove" @click=${()=>{this.confirmation?.resolve(true);this.confirmation=undefined;}}>${this.t('yes')}</button></div></div></div>`:nothing}
    </ha-card>`;
  }
  static styles=css`
    .popup-entities :is(ha-entity-picker,ha-area-picker){display:block;width:100%;min-width:0;overflow-wrap:normal}
    /* HA's picker renders the placeholder in a nested combo-box headline. */
    .popup-entities ha-entity-picker[data-empty]{--ha-font-size-m:17px}
    .entity-filters ha-area-picker{--ha-font-size-m:16px}
    .popup-entities .entity-search input::placeholder{font-size:17px}
    .entity-filters{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:16px 0;color:var(--secondary-text-color,#60666b)}
    .popup-entities h3{display:flex;align-items:center;gap:8px}
    .popup-entities h3 ha-icon{--mdc-icon-size:20px;flex:none;color:var(--primary-color,#286dcc);pointer-events:none}
    .entity-filters strong{font-size:16px;margin-bottom:-4px}
    .entity-filters :is(label,.area-field)>span,.popup-name label>span{font-weight:700}
    .popup-name label>span{display:block;margin-bottom:8px}
    /* WebKit propagates a long option's intrinsic width past the select. */
    .dialog .entity-filters label{position:relative;overflow:clip;overflow-clip-margin:4px}
    .dialog .entity-filters label,.area-field,.dialog .entity-search{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:0;line-height:1.3}
    .dialog .entity-filters select,.dialog .entity-search input{height:52px;font-size:16px;padding:10px 16px;background:var(--input-fill-color,var(--secondary-background-color,#eee));color:var(--primary-text-color,#222);border:0;border-bottom:1px solid var(--secondary-text-color,#777);border-radius:4px 4px 0 0;text-overflow:ellipsis}
    .dialog .entity-filters select{appearance:none;padding-inline-end:44px;font-weight:var(--ha-font-weight-normal,400)}
    .dialog .entity-filters select.domain{background:transparent}
    .entity-filters select:focus-visible{outline:2px solid var(--primary-color,#286dcc);outline-offset:-2px}
    .entity-filters select:has(option[value=""]:checked){color:var(--secondary-text-color,#60666b)}
    .entity-filters label::after{content:'';position:absolute;inset-inline-end:20px;bottom:24px;border:4px solid transparent;border-bottom:0;border-top-color:currentColor;pointer-events:none}
    .popup-entities .choices{max-height:min(180px,24dvh);margin-top:6px}
    .popup-entities .choices button{overflow-wrap:anywhere}
    :is(.popup-name,.popup-entities) .popup-actions .tools{flex-wrap:wrap}
    .dialog .language{font-weight:600;margin-bottom:4px}.language select{margin-top:5px;font-weight:400}
    #language-help{font-size:13px;color:var(--secondary-text-color,#666);margin-bottom:12px}
    ha-card:not([lang="en-GB"]) .entity button{max-width:42%;min-width:0;overflow-wrap:anywhere}
    ha-card:not([lang="en-GB"]) .entity span{min-width:20%;overflow-wrap:anywhere}
    .dialog{overflow-wrap:anywhere}.dialog select,.band-endpoint,.header-heading,.header-heading h2{min-width:0;max-width:100%}
    .entity button{overflow-wrap:anywhere}
    @media(max-width:480px){ha-card:not([lang="en-GB"]) .band-times{grid-template-columns:1fr;gap:0}ha-card:not([lang="en-GB"]) .band-endpoint>label>select{max-width:100%}}
    .editor-order-controls{position:absolute;top:6px;right:8px;z-index:3;display:flex;gap:4px}.editor-order-controls button{min-width:36px;min-height:36px;padding:4px 7px;font-size:20px;line-height:1}.editing .timeline-region>.days{padding-right:86px;box-sizing:border-box}.setback-sharing .filter-check{margin-bottom:0}.setback-sharing small{font-size:11px;margin:2px 0 0}
    header .away-control{grid-template-columns:auto auto;column-gap:6px;justify-content:end}.away-return{grid-column:1/-1}
    header .settings-cog,.edit-actions .schedule-settings{display:grid;place-items:center;flex:none;box-sizing:border-box;width:36px;padding:4px;border-radius:5px;--mdc-icon-size:22px}
    header .settings-cog,.edit-footer .edit-actions button{min-height:36px}
    @media(max-width:850px){header .settings-cog,.edit-footer .edit-actions button{min-height:40px}}
    .dialog:is(.popup-global,.popup-schedule,.popup-band){max-width:660px;max-height:calc(100dvh - 24px);overscroll-behavior:contain;box-shadow:0 4px 14px #0003;border:1px solid var(--divider-color,#aaa);font-size:16px;line-height:1.25}
    .backdrop:has(.popup-global){background:transparent}.dialog.popup-global{position:absolute;width:calc(100% - 16px)}
    .backdrop .dialog.popup-band{max-width:840px}.popup-band .fixed-time,.band-endpoint>label>select,.band-endpoint input[type=number]{max-width:175px}
    .dialog .policy{margin:12px 0}.policy legend{font-size:17px;font-weight:bold;padding:0;width:100%}
    .policy+.policy legend{border-top:1px solid var(--divider-color,#aaa);padding-top:12px}
    .dialog .policy label{display:flex;align-items:flex-start;gap:10px;border:1px solid transparent;border-radius:5px;margin:4px 0;padding:7px 9px;cursor:pointer}
    .dialog .policy:disabled label{cursor:default}.dialog .policy label.chosen{border-color:color-mix(in srgb,var(--green) 32%,transparent);background:color-mix(in srgb,var(--green) 11%,transparent)}
    .policy small{font-size:14px;color:var(--secondary-text-color,#666);margin-top:2px}
    .dialog .policy input{flex:none;width:19px;height:19px;margin:1px 0 0;padding:0;accent-color:var(--green)}
    .policy~.popup-actions{justify-content:flex-end;flex-direction:row-reverse}.policy~.popup-actions .tools{margin-left:auto}.policy~.popup-actions .popup-trash{margin:0}
    .policy~.popup-actions .save{background:color-mix(in srgb,var(--green) 14%,transparent)}
    fieldset{border:0;padding:0;margin:0;min-width:0}.one-off-details{display:flex;align-items:center;gap:6px;font-size:14px}.one-off-details ha-icon{color:#e53935}
    :host{--orange:#ff861f;--blue:var(--info-color,#009edc);--green:var(--success-color,#23ad4b);--red:var(--error-color,#b71936);--timeline-min-width:600px;display:block;color:var(--primary-text-color,#222);font-family:var(--paper-font-body1_-_font-family,Arial,sans-serif)}
    ha-card{display:block;position:relative;background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:0;overflow:clip;padding-bottom:0}
    header{background:var(--app-header-background-color,var(--primary-color,#03a9f4));color:var(--primary-text-color,#222);display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:14px 12px 6px}.header-heading{display:flex;align-items:center;gap:12px;flex-wrap:wrap}h2{font-size:22px;font-weight:500;margin:0}.header-space{flex:1}header button{font-size:12px;min-height:36px;padding:5px 9px;border-radius:5px}h3{margin-top:0}
    button,input{font:inherit}button{cursor:pointer;border:1px solid var(--divider-color,#666);border-radius:7px;min-height:44px;padding:6px 12px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}button:disabled{cursor:default;opacity:.6}button:focus-visible,input:focus-visible{outline:3px solid var(--primary-color,#009edc);outline-offset:2px}
    .selected,.add,.enable{background:var(--green);color:white}.away,.disable,.days button:not(.selected){background:var(--disabled-text-color,#777);color:white}.remove{background:var(--red);color:white}.save{border:2px solid var(--green)}
    .card-update{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 12px;background:var(--secondary-background-color,#eee);border-bottom:1px solid var(--divider-color,#666)}.card-update p{margin:0;font-size:14px}
    .days button.enable{background:var(--green);color:white}
    .days .disabled-day,.view-days .view-day.disabled-day{background:#000;color:#fff;position:relative}.disabled-day::after{content:'×';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ff3030;font-size:38px;font-weight:300;line-height:1;pointer-events:none}
    .sub-disabled-until{font-size:12px;color:var(--secondary-text-color,#666);margin:4px 0 8px}
    .day-box{border:2px solid var(--primary-text-color,#111);border-radius:6px;font-size:20px;font-weight:500;text-align:center;box-sizing:border-box;min-width:112px;margin:0;padding:2px 10px}
    header{position:sticky;top:var(--header-height,0px);z-index:5}
    section{position:relative;display:grid;grid-template-columns:354px minmax(0,1fr);gap:0;border-bottom:2px solid var(--primary-text-color,#111);padding:0;align-items:stretch}section::after{content:'';position:absolute;left:0;right:0;bottom:-2px;height:2px;background:var(--primary-text-color,#111);z-index:2;pointer-events:none}
    .schedule-panel{position:relative;z-index:2;min-width:0;padding:6px 8px;background:var(--schedule-panel-background,color-mix(in srgb,var(--app-header-background-color,var(--primary-color,#03a9f4)) 55%,var(--card-background-color,#fff)));border:1px solid var(--primary-text-color,#111);border-bottom:0;box-sizing:border-box;display:flex;flex-direction:column}
    .category-watermark{position:absolute;z-index:0;top:42px;right:12px;max-width:45%;font-size:44px;font-weight:700;line-height:1.1;color:var(--secondary-text-color,#999);opacity:.25;pointer-events:none;overflow-wrap:anywhere;text-align:right}.timeline-region{position:relative;z-index:2}
    .section-meta .tools .activate-now{width:32px;flex:none;padding:0;display:inline-grid;place-items:center;text-align:center}.activate-now ha-icon{--mdc-icon-size:18px;display:block;width:18px;height:18px;line-height:0}.section-meta .tools .activate-now.running{background:#27773b;color:#ffe34f;font-size:10px;letter-spacing:-.25px;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
    .section-meta{display:flex;gap:6px;align-items:center;flex-wrap:nowrap;min-height:36px;margin-bottom:6px}.name{background:transparent;border:0;border-radius:0;color:var(--primary-text-color,#222);font-size:22px;font-weight:500;text-align:left;min-width:0;flex:1;overflow-wrap:anywhere;padding:2px 3px}.name:disabled{opacity:1}.section-meta .tools{margin-left:auto;flex-wrap:nowrap}.section-meta .tools button{font-size:12px;padding:5px 8px;min-height:36px}.section-meta .tools .burger{font-size:21px;line-height:1;padding:5px 8px}
    .entities{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.entity{display:flex;align-items:stretch;margin:0;gap:0;min-width:0}.entity span{flex:1;min-width:0;overflow-wrap:anywhere;border:2px solid var(--primary-text-color,#222);padding:5px 3px;text-align:center;font-size:12px;line-height:1.2;background:var(--ha-card-background,var(--card-background-color,#fff))}.entity button{font-size:11px;padding:4px 3px;min-width:34px;min-height:34px}.entity .setback,.entity .target{max-width:60px;overflow-wrap:anywhere}.entity .setback{background:var(--blue);color:#071820;border-radius:0 6px 6px 0;border:0}.entity .target{background:var(--orange);color:#221000;border-radius:6px 0 0 6px;border:0}.entity button:disabled{opacity:1}.entity .remove{border-radius:5px;min-width:28px;margin-left:3px;padding:3px}small{font-size:10px;display:block}.entity .target small,.entity .setback small{font-size:9px;display:inline}
    .editing .entities{grid-template-columns:repeat(2,minmax(0,1fr))}.editing .entity span{font-size:11px}.editing .entity button{min-width:28px;min-height:34px;padding:4px 2px}.editing .entity .trash-button{min-width:24px;padding:2px;margin-left:1px}.trash-icon{display:block;width:20px;height:20px;flex-shrink:0}.trash-button{background:transparent;color:var(--secondary-text-color,#666);border:0;border-radius:5px;display:grid;place-items:center;cursor:pointer}.trash-button:hover{color:var(--error-color,#b71936);background:color-mix(in srgb,var(--error-color,#b71936) 10%,transparent)}.section-trash{min-width:36px;padding:6px}.section-trash .trash-icon{width:24px;height:24px}.entity-trash .trash-icon{width:15px;height:15px}
    .edit-footer{margin-top:auto;padding-top:32px;container-type:inline-size}
    .edit-actions,.activation-actions,.edit-bottom{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    .edit-actions{margin-bottom:10px}
    .edit-actions button{font-size:11px;padding:5px;max-width:100%;overflow-wrap:anywhere}
    .activation-actions{flex-wrap:nowrap;max-width:100%;gap:inherit}
    .edit-bottom .tools{margin-left:auto;gap:4px}
    .edit-bottom button{font-size:11px;min-height:32px;padding:5px 7px}
    .edit-bottom .category-button{max-width:100%;overflow-wrap:anywhere}
    @container (max-width:310px){.edit-actions{gap:4px}.edit-actions button:not(.schedule-settings){padding-inline:2px;font-size:10px}}
    .view-days{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:0 0 4px}.view-day{display:inline-block;border-radius:5px;padding:4px 6px;font-size:11px;font-weight:600;line-height:1.2}.view-day.active{background:color-mix(in srgb,var(--green) 28%,var(--card-background-color,#fff));color:var(--primary-text-color,#222)}.view-day.inactive{background:var(--disabled-text-color,#777);color:white}
    .view-sub-number{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:26px;height:26px;min-height:26px;padding:0;border:0;margin-left:4px;border-radius:50%;font-size:11px;font-weight:600;line-height:1.2;color:var(--primary-text-color,#222);background:color-mix(in srgb,var(--green) 28%,var(--card-background-color,#fff))}.view-sub-number.preview{background:var(--disabled-text-color,#777);color:white}
    .view-sub-number.named{width:auto;height:auto;min-height:26px;max-width:100%;box-sizing:border-box;border-radius:6px;padding:5px 8px;flex-shrink:1;overflow-wrap:anywhere}
    .view-day{border:2px solid transparent;box-sizing:border-box}.view-day.inactive,.view-day.active{min-height:0;min-width:0;cursor:pointer}.view-day.unscheduled{background:#fff;color:#000;border-color:#000;cursor:default}.view-day.previewed{border-color:var(--blue);box-shadow:0 0 0 1px var(--blue)}.peek-timeline{position:relative}.timeline-region{position:relative}.peek-timeline.status-preview{position:absolute;left:8px;right:8px;bottom:0}.empty.peek-status{color:#ddd;pointer-events:none}
    .shared-time{position:absolute;width:0;pointer-events:none}.shared-time-label{position:absolute;z-index:3;left:0;top:0;transform:translateX(-50%);box-sizing:border-box;width:64px;height:30px;display:grid;place-items:center;border:2px solid var(--orange);border-radius:8px;background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--orange);font-size:16px;font-weight:700}.shared-time-line{position:absolute;z-index:1;top:30px;bottom:0;left:-1.75px;width:3.5px;background:var(--orange)}.clear-filter{min-width:36px;padding:5px 8px}
    .filter-controls{display:inline-flex;gap:0;flex-shrink:0;align-items:stretch}.filter-controls.filtered .clear-filter{border-radius:5px 0 0 5px}.filter-controls.filtered button:last-child{border-radius:0 5px 5px 0}
    .category-controls button,.filter-controls button:not(.selected):not(.remove){background:transparent;border-color:color-mix(in srgb,currentColor 35%,transparent)}.away-control{margin-inline-start:8px;display:grid;justify-items:end;gap:2px}.away-return{font-size:11px;max-width:220px;text-align:right;overflow-wrap:anywhere}
    header button.away{background:color-mix(in srgb,var(--disabled-text-color,#777) 40%,var(--card-background-color,#fff));color:var(--primary-text-color,#222)}
    .category-controls{display:flex;gap:4px}.category-heading{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:48px;border-radius:0;border:0;border-top:1px solid var(--divider-color,#777);border-bottom:1px solid var(--divider-color,#777);padding:8px 12px;background:var(--secondary-background-color,#eee);position:relative;z-index:3}.category-heading.running{background:color-mix(in srgb,var(--green) 12%,var(--card-background-color,#fff))}.category-activity{text-align:left;font-size:13px;font-weight:500;flex-shrink:0}.category-title{margin-left:auto;text-align:right;font-size:18px;font-weight:700;overflow-wrap:anywhere;min-width:0}.category-arrow{flex:0 0 24px;width:24px;height:24px;display:flex;align-items:center;justify-content:center}.category-arrow svg{display:block;width:24px;height:24px;transform-origin:center}.category-arrow svg.expanded{transform:rotate(180deg)}.category-content[hidden]{display:none}
    .entity-list{min-height:0}.entity-list.overflowing{max-height:180px;overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;overscroll-behavior-y:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.entity-list:focus-visible{outline:2px solid var(--blue);outline-offset:2px}.entity-scroll-controls{display:flex;gap:4px;align-items:center;justify-content:flex-end;margin-bottom:4px}.entity-scroll-controls span{margin-right:auto;font-size:11px}.entity-scroll-controls button{min-height:28px;min-width:32px;padding:2px 6px;font-size:18px;line-height:1}
    .timeline-region{min-width:0;padding:8px 8px 0}.empty{font-size:25px;font-weight:bold;text-align:center;color:var(--secondary-text-color,#777);padding:25px}.tools,.days{display:flex;gap:6px;flex-wrap:wrap}.days button{padding:6px 9px}.hint{font-size:12px;color:var(--secondary-text-color,#666);line-height:1.5;margin:10px 14px}.error{margin:12px;color:var(--error-color,#b71936);overflow-wrap:anywhere}.validation{font-size:14px}
    .add-band{margin-bottom:8px}.sub-selector{font:inherit;min-height:44px;min-width:64px;max-width:220px;padding:6px 8px;border:1px solid var(--divider-color,#777);border-radius:7px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}
    .sub-name{display:block;font-size:12px;margin:8px 0;max-width:300px}.sub-name input{display:block;box-sizing:border-box;width:100%;margin-top:4px;padding:8px;border:1px solid var(--divider-color,#777);border-radius:6px;background:var(--secondary-background-color,#eee);color:var(--primary-text-color,#222)}
    .backdrop{position:fixed;inset:0;z-index:1000;background:#0007;display:flex;align-items:center;justify-content:center;padding:12px}.dialog{background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:12px;padding:16px;box-sizing:border-box;max-width:320px;width:100%;max-height:85dvh;overflow:auto}.dialog.popup-temperature,.dialog.popup-state,.dialog.popup-subs{max-width:280px}.dialog.popup-entities{max-width:380px}.dialog label{display:block;margin:10px 0}.dialog input,.dialog select{font:inherit;display:block;box-sizing:border-box;width:100%;padding:10px;background:var(--secondary-background-color,#eee);color:inherit;border:1px solid var(--divider-color,#777);border-radius:6px}.choices{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto}.choices button{text-align:left}.dialog p{font-size:14px;line-height:1.5}.band-times{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dialog .band-help{margin:8px 0 20px}.popup-actions{display:flex;gap:8px;align-items:center;justify-content:space-between}.popup-trash{min-width:44px;min-height:44px;color:var(--error-color,#b71936);margin-left:auto;padding:8px}
    .filter-options{border:1px solid var(--divider-color,#777);border-radius:7px;max-height:260px;overflow:auto;padding:8px 12px}.dialog .filter-check{display:flex;align-items:center;gap:10px;min-height:36px;margin:4px 0;cursor:pointer}.dialog .filter-check input{display:inline-block;width:18px;height:18px;flex:0 0 18px;margin:0;padding:0;accent-color:var(--primary-color,#03a9f4)}
    .dialog .away-choice{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--divider-color,#777);border-radius:7px;cursor:pointer}.dialog .away-choice.chosen{border-color:var(--green);background:color-mix(in srgb,var(--green) 10%,var(--card-background-color,#fff))}.dialog .away-choice input{width:18px;height:18px;flex-shrink:0;margin:0;accent-color:var(--green)}.away-choice small{font-size:12px;margin-top:3px}.dialog .away-help{font-size:13px;line-height:1.4}.dialog .away-timezone{font-size:12px;color:var(--secondary-text-color,#777)}.away-off{margin:6px 0;background:var(--secondary-background-color,#eee)}
    .away-progress,.device-progress{font-size:13px;color:var(--secondary-text-color,#777)}.device-progress{margin:6px 12px}
    .disabled-placeholder{visibility:hidden}.disabled-label{position:absolute;top:42px;left:0;right:0;text-align:center;color:#aaa}.empty.disabled-empty{margin:0;padding:0;height:56px}
    .disabled-schedule .view-day.active,.disabled-schedule .view-day.inactive,.disabled-schedule .view-sub-number{background:#aaa;color:#333}
    .disabled-schedule .entity .target,.disabled-schedule .entity .setback{background:#aaa;color:#333}.disabled-schedule .entity>span{background:#eee;color:#666;border-color:#aaa}
    .endpoint-preview{display:block;font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}.endpoint-clamp{display:block;font-size:12px;color:var(--secondary-text-color,#777);margin-top:4px}.dialog .band-preview-date{margin:8px 0;font-size:12px;color:var(--secondary-text-color,#777)}
    .fixed-time{display:flex;align-items:center;gap:3px}.dialog .fixed-time select{min-width:0;flex:1;padding:10px 3px;font-variant-numeric:tabular-nums}
    section.preview-open{z-index:4}.preview-selection{position:relative;display:grid;align-self:flex-start;min-width:0;max-width:100%}.preview-selection>.view-sub-number{grid-area:1/1;justify-self:start}.preview-size{grid-area:1/1;display:grid;visibility:hidden;pointer-events:none;min-width:26px;min-height:26px;box-sizing:border-box;max-width:100%;margin-left:4px;padding:5px 8px;font-size:11px;font-weight:600;line-height:1.2}.preview-size>span{grid-area:1/1;min-width:0;overflow-wrap:anywhere}.preview-options{position:absolute;z-index:5;top:calc(100% + 4px);left:4px;display:flex;flex-direction:column;gap:4px;margin:0;padding:5px;border:1px solid var(--divider-color,#777);border-radius:6px;background:var(--ha-card-background,var(--card-background-color,#fff));width:max-content;max-width:260px;max-height:120px;overflow:auto;box-sizing:border-box;box-shadow:0 3px 10px #0003}.preview-options button{text-align:left;font-size:11px;padding:6px 8px;overflow-wrap:anywhere;flex-shrink:0}.preview-options>span{font-size:11px;padding:6px}
     @media(max-width:850px){:host{--timeline-min-width:900px}section{grid-template-columns:1fr}.schedule-panel{border-bottom:1px solid var(--primary-text-color,#111)}.timeline-region{padding:8px;grid-column:1}.category-watermark{top:auto;bottom:116px;max-width:55%}.disabled-schedule .category-watermark{bottom:12px;max-width:40%}.disabled-label{top:52px;left:12px;right:50%;text-align:left}.empty.disabled-empty{height:68px}.header-heading{flex-basis:100%}header .header-space{display:none}.entity span{font-size:13px}.entity button{min-height:40px}.section-meta .tools button,header button{min-height:40px}.editing .entity button{min-height:44px}.editing .section-meta{padding-right:86px}.editing .timeline-region>.days{padding-right:0}}
    @media(max-width:420px){header{padding:10px 8px 6px}.entities{gap:4px}.entity button{min-width:30px;padding:4px 2px}.entity .remove{min-width:28px}.name{font-size:20px}.days{gap:4px}.days button{padding:6px 8px}}
  `;
}
if(!customElements.get('scheduling-manager-card'))customElements.define('scheduling-manager-card',SchedulingManagerCard);
// Keep existing dashboards/resources compatible while the visible project name changes.
(window as any).customCards=(window as any).customCards??[];
if(!(window as any).customCards.some((card:{type:string})=>card.type==='scheduling-manager-card'))(window as any).customCards.push({
  type:'scheduling-manager-card',name:'Visual Scheduler',
  get description(){
    const hass=document.querySelector<HTMLElement&{hass?:Hass}>('home-assistant')?.hass;
    return new Localizer(resolveLanguage(readPreference(hass?.user?.id),hass?.language)).t('description');
  }
});
