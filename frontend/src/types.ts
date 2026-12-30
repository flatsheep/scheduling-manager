export interface Temperature { value: number; unit: string }
export interface Saved {replacements?:Record<string,string>}
export type EntityState = string | number;
export interface Setting {entity_id: string; registry_id?: string | null; setback?: Temperature}
export interface Membership {entity_key: string; target?: Temperature; setback?:Temperature;setback_shared?:boolean; start_state?: EntityState; end_state?: EntityState; start_unit?: string; end_unit?: string}
export interface DynamicTime {event: string; offset: number}
export type SolarMinutes = Record<string, number|null>;
export interface OneOffRun {start:string;end:string;day:string;minutes?:[number,number];entities:Membership[];settings:Record<string,Setting>;start_recorded?:boolean;end_recorded?:boolean}
export interface Defaults {enforcement?:'flexible'|'strict';recovery?:'enabled'|'disabled'}
export interface Policy {enforcement?:Defaults['enforcement']|'inherit';recovery?:Defaults['recovery']|'inherit'}
export interface Band extends Policy {id: string; start_minute: number; end_minute: number; start_dynamic?:DynamicTime;end_dynamic?:DynamicTime;enabled?:boolean;disabled_until?:string;one_off?:boolean;one_off_after?:string;one_off_run?:OneOffRun}
export interface Sub {id: string; name?: string; days: number[]; bands: Band[]; enabled?:boolean; disabled_until?:string}
export interface Section extends Policy {id: string; name: string; category?: string|null;display_order?:number; enabled?: boolean; away_enabled?: boolean; activate_now?: number|'prompt'; entities: Membership[]; sub_schedules: Sub[]}
export interface Model extends Defaults {revision: number; away: boolean; away_until?:string; entity_settings: Record<string, Setting>; schedules: Section[]}
export interface EntityLocation {area_id:string|null;area_name:string|null;floor_id:string|null;floor_name:string|null}
export interface Saved {model: Model; timezone: string; card_version?:string; solar_times?:Record<string,SolarMinutes>; active_schedules?:Record<string,boolean>;activation_until?:Record<string,string>;activation_allowed?:string[];locations?:Record<string,EntityLocation>; applying?:boolean; editable: boolean; status: Record<string, {entity_id: string; message: string}>; storage_error?: string;one_off_status?:Record<string,{status:string;start:string|null;end:string|null}>}
export interface Capability {entity_id: string; registry_id?: string | null; name: string; kind?: string; unit?: string; min?: number; max?: number; step?: number; current?: EntityState; options?: string[]; min_length?: number; max_length?: number; pattern?: string; supported: boolean; available: boolean; reason?: string}
export interface Hass {
  language?:string;
  user?:{id:string};
  entities?:Record<string,{area_id?:string|null;device_id?:string|null;disabled_by?:string|null}>;
  devices?:Record<string,{area_id?:string|null;disabled_by?:string|null}>;
  areas?:Record<string,{area_id:string;name:string}>;
  states: Record<string, {state?:string;attributes: Record<string, any>}>;
  callWS<T>(message: Record<string, unknown>): Promise<T>;
  connection: {
    subscribeMessage<T>(callback: (data: T) => void, message: Record<string, unknown>): Promise<() => void>;
    addEventListener?(event: 'ready' | 'disconnected', callback: () => void): void;
    removeEventListener?(event: 'ready' | 'disconnected', callback: () => void): void;
  };
}
export interface Draft {section: Section; settings: Record<string, Setting>; revision: number; selected: number; deleted: boolean; isNew: boolean;display_position?:number}
