import { Role } from '@provision/shared';
import { es } from '../i18n/es';

export interface NavItem {
  path: string;
  label: string;
}

const ALL_ROLES: Role[] = [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin];

const items: { item: NavItem; roles: Role[] }[] = [
  { item: { path: '/', label: es.nav.home }, roles: ALL_ROLES },
  {
    item: { path: '/solicitudes', label: es.nav.requests },
    roles: [Role.General, Role.AreaManager, Role.Control, Role.Treasury, Role.Admin],
  },
  {
    item: { path: '/liquidaciones', label: es.nav.settlements },
    roles: [Role.General, Role.AreaManager, Role.Control, Role.Admin],
  },
  {
    item: { path: '/bandeja', label: es.nav.inbox },
    roles: [Role.AreaManager, Role.Control, Role.Treasury],
  },
  { item: { path: '/consultas', label: es.nav.reports }, roles: ALL_ROLES },
  { item: { path: '/admin', label: es.nav.admin }, roles: [Role.Admin] },
];

/** Navigation entries visible to the roles, keeping only routes that exist in the router. */
export function navItemsFor(
  roles: readonly Role[],
  routeExists: (path: string) => boolean,
): NavItem[] {
  return items
    .filter(({ roles: allowed }) => allowed.some((role) => roles.includes(role)))
    .map(({ item }) => item)
    .filter((item) => routeExists(item.path));
}
