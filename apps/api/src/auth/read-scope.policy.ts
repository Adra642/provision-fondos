import { ObservationOrigin, RequestStatus, Role, SettlementStatus } from '@provision/shared';
import type { CurrentUser } from './auth.types';

/** One condition; a person sees the union of the clauses of all their roles. */
export type ScopeClause =
  | { kind: 'all' }
  | { kind: 'requester'; personId: number }
  | { kind: 'department'; departmentId: number; excludeStatuses?: readonly number[] }
  | { kind: 'statuses'; statuses: readonly number[] }
  | { kind: 'origin'; statuses: readonly number[]; origin: ObservationOrigin };

/** Read scope for each kind of document. An empty list means nothing is visible. */
export interface ReadScope {
  requests: ScopeClause[];
  settlements: ScopeClause[];
}

/**
 * Single source of truth for what each role may read (decision 0010).
 * Business rule: General sees their own; Area Manager their department (settlements
 * once submitted); Control the documents that reached Control; Treasury authorized
 * and delivered requests; Admin everything. The union of all held roles applies.
 * Rejection or observation by Control is recognised by `origin = CONTROL`.
 */
export function readScopeFor(
  user: Pick<CurrentUser, 'personId' | 'roles' | 'managedDepartmentId'>,
): ReadScope {
  const scope: ReadScope = { requests: [], settlements: [] };
  for (const role of user.roles) {
    if (role === Role.Admin) {
      scope.requests.push({ kind: 'all' });
      scope.settlements.push({ kind: 'all' });
    } else if (role === Role.General) {
      scope.requests.push({ kind: 'requester', personId: user.personId });
      scope.settlements.push({ kind: 'requester', personId: user.personId });
    } else if (role === Role.AreaManager && user.managedDepartmentId !== null) {
      scope.requests.push({ kind: 'department', departmentId: user.managedDepartmentId });
      scope.settlements.push({
        kind: 'department',
        departmentId: user.managedDepartmentId,
        excludeStatuses: [SettlementStatus.Editing],
      });
    } else if (role === Role.Control) {
      scope.requests.push({
        kind: 'statuses',
        statuses: [RequestStatus.Approved, RequestStatus.Authorized, RequestStatus.Delivered],
      });
      scope.settlements.push(
        {
          kind: 'statuses',
          statuses: [
            SettlementStatus.Approved,
            SettlementStatus.SentToControl,
            SettlementStatus.Authorized,
          ],
        },
        {
          kind: 'origin',
          statuses: [SettlementStatus.Observed, SettlementStatus.Rejected],
          origin: ObservationOrigin.Control,
        },
      );
    } else if (role === Role.Treasury) {
      scope.requests.push({
        kind: 'statuses',
        statuses: [RequestStatus.Authorized, RequestStatus.Delivered],
      });
    }
  }
  return scope;
}
