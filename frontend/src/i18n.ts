import {messages,type Row} from './messages';
import {timeMessages} from './time-messages';
import {validationMessages} from './validation-messages';
import type {EntityState} from './types';

export const languages={auto:'Auto',en:'English',fr:'Français',de:'Deutsch',es:'Español',nl:'Nederlands'} as const;
export type Preference=keyof typeof languages;
export type Language=Exclude<Preference,'auto'>;
const column={en:0,fr:1,de:2,es:3,nl:4} as const;
export const catalogue={...messages,...timeMessages,...validationMessages};
export type Key=keyof typeof catalogue;
type Values=Record<string,string|number|undefined>;
export type Translate=(key:Key, values?:Values)=>string;

export function preference(value?:string|null):Preference {
  return value && Object.hasOwn(languages,value)?value as Preference:'auto';
}
export function resolveLanguage(choice:Preference,ha?:string):Language {
  const candidate=choice==='auto'?preference(ha?.trim().toLowerCase().split(/[-_]/)[0]):choice;
  return candidate==='auto'?'en':candidate;
}
export const preferenceKey=(id:string)=>`scheduling-manager:language:${id}`;
export function readPreference(id?:string):Preference {
  try{return id?preference(localStorage.getItem(preferenceKey(id))):'auto';}catch{return 'auto';}
}
export function savePreference(id:string|undefined,choice:Preference):boolean {
  if(!id)return false;
  try{
    if(choice==='auto')localStorage.removeItem(preferenceKey(id));
    else localStorage.setItem(preferenceKey(id),choice);
    // Browser storage events only reach other documents.
    window.dispatchEvent(new Event('scheduling-manager-language'));
    return true;
  }catch{return false;}
}

export function format(row:Partial<Row>,language:Language,values:Values={}):string {
  return (row[column[language]]||row[0]||'').replace(/\{(\w+)\}/g,(_,key:string)=>String(values[key]??'—'));
}
// The v1 WebSocket protocol supplies a code plus an English reason, sometimes
// prefixed with a field path. Only recognise exact scheduler reasons here;
// never pass user labels, custom state values or arbitrary text through this map.
const reasons=new Map<string,Key>([
  ...Object.entries(validationMessages).map(([key,row]):[string,Key]=>[row[0],key as Key]),
  ['You do not have permission to control this schedule','denied'],
  ['Enable this schedule first','enableFirst'],['This schedule is suspended by Away','suspended'],
  ['Selected one-off weekdays are read-only','readOnly'],['One-off bands have no individual enable/disable control','onceDisable'],
  ['Choose a return date and time','dateTime'],['Choose a valid return date and time','dateTime'],
  ["Choose one of the entity's available states",'invalidState'],['Bands cannot overlap','overlap'],
  ['Use endpoints with positive duration','invalidTime'],['Use five-minute fixed endpoints','invalidTime'],
  ['Select at least one weekday','needDays'],['Weekdays must be disjoint','duplicateDay'],
  ['Use at most ten bands','limit'],['Enter a name','enterName'],['Add at least one writable entity','needEntity'],
  ['Use one to seven sub-schedules','invalidSubs'],['Unknown or duplicate entity','invalidId'],
  ['Expected solar event and offset','invalidSolar'],['Unknown solar event','invalidSolar'],
  ['Offset must be integer minutes from -300 to 300','invalidSolar'],
  ['Conflict: reload saved state','stale'],['Conflict: reload saved state; your unsaved changes are retained','stale'],
]);
const states=new Set(['open','closed','locked','unlocked','active','paused','idle','cleaning','mowing','docked','playing',
  'armed_home','armed_away','armed_night','armed_vacation','armed_custom_bypass','disarmed']);

export class Localizer {
  readonly locale:string;
  readonly days:string[];
  readonly weekdays:string[];
  private readonly plurals:Intl.PluralRules;
  private readonly numbers:Intl.NumberFormat;
  constructor(readonly language:Language){
    this.locale=language==='en'?'en-GB':language;
    this.plurals=new Intl.PluralRules(this.locale);
    this.numbers=new Intl.NumberFormat(this.locale,{useGrouping:false,maximumFractionDigits:15});
    // Monday first, independent of the browser's time zone and week start.
    const names=(weekday:'short'|'long')=>{
      const formatter=new Intl.DateTimeFormat(this.locale,{timeZone:'UTC',weekday});
      return Array.from({length:7},(_,i)=>formatter.format(Date.UTC(2024,0,1+i)));
    };
    this.days=names('short').map(name=>name.replace(/\.$/,'').toLocaleUpperCase(this.locale));
    this.weekdays=names('long');
  }
  t:Translate=(key,values)=>format(catalogue[key]??[],this.language,values);
  count(kind:'active'|'entities',count:number){
    return this.t(`${kind}${this.plurals.select(count)==='one'?'One':'Other'}`,{count:this.number(count)});
  }
  number(value?:number){return value===undefined?'—':this.numbers.format(value);}
  feedback(message:string,code?:string){
    if(message==='identity_changed')return this.t('replacement');
    if(message==='cooldown'||message==='feedback_paused')return this.t('feedbackPaused');
    if(message==='unavailable'||message==='invalid_target')return this.t('pendingTarget');
    if(['RuntimeError','TimeoutError','delivery_failed','Operation failed'].includes(message))return this.t('failedAction');
    if(this.language==='en')return message;
    if(code==='conflict')return this.t('stale');
    if(code==='schedule_active')return this.t('alreadyActive');
    if(code==='not_loaded')return this.t('setup');
    const parts=message.split(': ');
    const reason=parts.at(-1)!;
    const key=reasons.get(message)??reasons.get(reason);
    if(key)return this.t(key);
    const range=reason.match(/^Must be between ([\d.-]+) and ([\d.-]+) (°[CF])$/);
    if(range)return this.t('tempRange',{min:this.number(+range[1]),max:this.number(+range[2]),unit:range[3]});
    const step=reason.match(/^Must follow ([\d.-]+) increments from ([\d.-]+); unit conversion may require correction$/);
    if(step)return this.t('tempStep',{step:this.number(+step[1]),min:this.number(+step[2])});
    if(code==='validation')return `${this.t(parts.length>1?'invalidSetting':'invalidData')}${parts.length>1?`: ${parts[0]}`:''}`;
    return message;
  }
  date(iso:string){
    return new Intl.DateTimeFormat(this.locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(`${iso}T12:00:00Z`));
  }
  state(value:EntityState,eid:string,zone='UTC'){
    if(typeof value==='number')return this.number(value);
    const domain=eid.split('.')[0];
    if(['date','datetime','input_datetime'].includes(domain)&&/^\d{4}-\d\d-\d\d/.test(value)){
      // Floating helper dates are wall times. Only zoned instants need conversion.
      const zoned=/(?:Z|[+-]\d\d:\d\d)$/.test(value);
      const date=new Date(value.length===10?`${value}T12:00Z`:value.replace(' ','T')+(zoned?'':'Z'));
      if(Number.isFinite(date.getTime()))return new Intl.DateTimeFormat(this.locale,{
        timeZone:zoned?zone:'UTC',dateStyle:'short',timeStyle:value.length===10?undefined:'medium',hourCycle:'h23'
      }).format(date);
    }
    if(['select','input_select','text','input_text','water_heater'].includes(domain))return value;
    if(value==='on'||value==='off')return this.t(value==='on'?'onState':'offState');
    return states.has(value)?this.t(value as Key):value;
  }
}
export const english=new Localizer('en');
