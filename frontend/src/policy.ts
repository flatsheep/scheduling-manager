import {html} from 'lit';
import type {Policy} from './types';
import type {Translate} from './i18n';

type Choice<T> = [T, string, string];

function group<T extends string>(name:string, title:string, selected:T, choices:Choice<T>[], set:(value:T)=>void, locked=false) {
  return html`<fieldset class="policy" ?disabled=${locked}>
    <legend>${title}</legend>
    ${choices.map(([value,label,description])=>html`
      <label class=${selected===value?'chosen':''}>
        <input type="radio" name=${name} value=${value} aria-label=${label} aria-describedby=${`${name}-${value}`}
          .checked=${selected===value} @change=${()=>set(value)}>
        <span><strong>${label}</strong><small id=${`${name}-${value}`}>${description}</small></span>
      </label>`)}
  </fieldset>`;
}

export function policyFields(scope:'global'|'schedule'|'band', draft:Policy, changed:()=>void,t:Translate) {
  const inherit=(field:'Enforcement'|'Recovery'):Choice<'inherit'>[]=>scope==='global'?[]:
    [['inherit',t('inherit'),t(`${scope==='band'?'band':'inherit'}${field}`)]];
  return html`
    ${group('enforcement',t('enforcement'),draft.enforcement??(scope==='global'?'flexible':'inherit'),[
      ...inherit('Enforcement'),
      ['flexible',t('flexible'),t('flexibleHelp')],
      ['strict',t('strict'),t('strictHelp')]
    ],value=>{draft.enforcement=value;changed();})}
    ${group('recovery',t('recovery'),draft.recovery??(scope==='global'?'enabled':'inherit'),[
      ...inherit('Recovery'),
      ['enabled',t('enabled'),t('recoverHelp')],
      ['disabled',t('disabled'),t('skipHelp')]
    ],value=>{draft.recovery=value;changed();})}`;
}

export function recurrence(oneOff:boolean, locked:boolean, set:(once:boolean)=>void,t:Translate) {
  return group('recurrence',t('recurrence'),oneOff?'once':'recurring',[
    ['recurring',t('recurring'),t('repeatHelp')],
    ['once',t('once'),t('onceHelp')]
  ],value=>set(value==='once'),locked);
}
