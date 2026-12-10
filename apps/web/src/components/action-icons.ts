import type { RequestAction, SettlementAction } from '@provision/shared';
import type { IconName } from './icons';

/** The icon that goes with each workflow action; the button's text still names it. */
export const ACTION_ICONS: Record<RequestAction | SettlementAction, IconName> = {
  edit: 'edit',
  approve: 'check',
  observe: 'comment',
  reject: 'close',
  cancel: 'ban',
  authorize: 'shield',
  deliver: 'money',
  submit: 'send',
  send: 'send',
  return: 'undo',
  revert: 'undo',
};
