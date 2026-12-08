import type {Membership,Setting,Temperature} from './types';

export function setbackFor(member:Membership,setting:Setting):Temperature|undefined {
  return member.setback_shared?setting.setback:(member.setback??setting.setback);
}
