import { describe, expect, it } from 'vitest';
import { navItemsFor } from './nav';

const all = (_path: string): boolean => true;
type Roles = Parameters<typeof navItemsFor>[0]['roles'];
const labels = (roles: Roles, exists = all, hasSettlements = true) =>
  navItemsFor({ roles, hasSettlements }, exists).map((i) => i.path);

describe('navItemsFor', () => {
  it('shows the admin entry only to administrators', () => {
    expect(labels(['GENERAL'])).not.toContain('/admin');
    expect(labels(['ADMIN'])).toContain('/admin');
  });

  it('shows the inbox to managers, Control and Treasury but not to General users', () => {
    expect(labels(['GENERAL'])).not.toContain('/bandeja');
    expect(labels(['AREA_MANAGER'])).toContain('/bandeja');
    expect(labels(['CONTROL'])).toContain('/bandeja');
    expect(labels(['TREASURY'])).toContain('/bandeja');
  });

  it('leaves settlements out for someone they never concern', () => {
    const roles: Roles = ['AREA_MANAGER', 'TREASURY'];
    expect(labels(roles)).toContain('/liquidaciones');
    expect(labels(roles, all, false)).not.toContain('/liquidaciones');
  });

  it('hides entries whose route is not implemented yet', () => {
    expect(labels(['GENERAL'], (path) => path === '/')).toEqual(['/']);
  });

  it('shows nothing to Pending accounts', () => {
    expect(labels(['PENDING'])).toEqual([]);
  });
});
