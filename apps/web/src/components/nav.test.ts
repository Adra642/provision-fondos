import { describe, expect, it } from 'vitest';
import { navItemsFor } from './nav';

const all = (_path: string): boolean => true;
const labels = (roles: Parameters<typeof navItemsFor>[0], exists = all) =>
  navItemsFor(roles, exists).map((i) => i.path);

describe('navItemsFor', () => {
  it('shows the admin entry only to administrators', () => {
    expect(labels(['GENERAL'])).not.toContain('/admin');
    expect(labels(['ADMIN'])).toContain('/admin');
  });

  it('shows the inbox to managers, Control and Treasury but not to General users', () => {
    expect(labels(['GENERAL'])).not.toContain('/bandeja');
    expect(labels(['AREA_MANAGER'])).toContain('/bandeja');
    expect(labels(['TREASURY'])).toContain('/bandeja');
  });

  it('hides entries whose route is not implemented yet', () => {
    expect(labels(['GENERAL'], (path) => path === '/')).toEqual(['/']);
  });

  it('shows nothing to Pending accounts', () => {
    expect(labels(['PENDING'])).toEqual([]);
  });
});
