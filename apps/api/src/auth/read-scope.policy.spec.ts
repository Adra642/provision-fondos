import { ObservationOrigin, Role, SettlementStatus } from '@provision/shared';
import { describe, expect, it } from 'vitest';
import { readScopeFor } from './read-scope.policy';

const user = (roles: Role[], managedDepartmentId: number | null = null) => ({
  personId: 7,
  roles,
  managedDepartmentId,
});

describe('readScopeFor', () => {
  it('lets a General user read only their own requests and settlements', () => {
    const scope = readScopeFor(user([Role.General]));
    expect(scope.requests).toEqual([{ kind: 'requester', personId: 7 }]);
    expect(scope.settlements).toEqual([{ kind: 'requester', personId: 7 }]);
  });

  it('lets an Area Manager read their department, hiding settlements still in edition', () => {
    const scope = readScopeFor(user([Role.AreaManager], 4));
    expect(scope.requests).toEqual([{ kind: 'department', departmentId: 4 }]);
    expect(scope.settlements).toEqual([
      { kind: 'department', departmentId: 4, excludeStatuses: [SettlementStatus.Editing] },
    ]);
  });

  it('limits Control to what reached Control and recognises its own observations', () => {
    const scope = readScopeFor(user([Role.AreaManager, Role.Control], 2));
    expect(scope.requests).toContainEqual({ kind: 'statuses', statuses: [1, 5, 2] });
    expect(scope.settlements).toContainEqual({
      kind: 'origin',
      statuses: [SettlementStatus.Observed, SettlementStatus.Rejected],
      origin: ObservationOrigin.Control,
    });
  });

  it('gives Treasury only authorized and delivered requests and no settlements of its own role', () => {
    const scope = readScopeFor(user([Role.Treasury]));
    expect(scope.requests).toEqual([{ kind: 'statuses', statuses: [5, 2] }]);
    expect(scope.settlements).toEqual([]);
  });

  it('gives Admin everything', () => {
    const scope = readScopeFor(user([Role.Admin]));
    expect(scope.requests).toEqual([{ kind: 'all' }]);
    expect(scope.settlements).toEqual([{ kind: 'all' }]);
  });

  it('sees nothing when Pending or without roles', () => {
    expect(readScopeFor(user([Role.Pending]))).toEqual({ requests: [], settlements: [] });
    expect(readScopeFor(user([]))).toEqual({ requests: [], settlements: [] });
  });
});
