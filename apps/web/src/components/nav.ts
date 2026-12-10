import { type MeResponse, Role } from '@provision/shared';
import { es } from '../i18n/es';
import type { IconName } from './icons';

export interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

const ALL_ROLES: Role[] = [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin];

const items: { item: NavItem; roles: Role[] }[] = [
  { item: { path: '/', label: es.nav.home, icon: 'home' }, roles: ALL_ROLES },
  {
    item: { path: '/solicitudes', label: es.nav.requests, icon: 'request' },
    roles: [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin],
  },
  {
    item: { path: '/liquidaciones', label: es.nav.settlements, icon: 'settlement' },
    roles: [Role.General, Role.AreaManager, Role.Control, Role.Admin],
  },
  {
    item: { path: '/bandeja', label: es.nav.inbox, icon: 'inbox' },
    roles: [Role.AreaManager, Role.Control, Role.Treasury],
  },
  { item: { path: '/consultas', label: es.nav.reports, icon: 'chart' }, roles: ALL_ROLES },
  { item: { path: '/admin', label: es.nav.admin, icon: 'settings' }, roles: [Role.Admin] },
];

/**
 * Navigation entries visible to the person, keeping only routes that exist in the router.
 * Settlements are left out for someone they never concern.
 */
export function navItemsFor(
  { roles, hasSettlements }: Pick<MeResponse, 'roles' | 'hasSettlements'>,
  routeExists: (path: string) => boolean,
): NavItem[] {
  return items
    .filter(({ roles: allowed }) => allowed.some((role) => roles.includes(role)))
    .map(({ item }) => item)
    .filter((item) => hasSettlements || item.path !== '/liquidaciones')
    .filter((item) => routeExists(item.path));
}
