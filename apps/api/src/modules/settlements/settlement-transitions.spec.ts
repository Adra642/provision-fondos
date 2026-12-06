import { ObservationOrigin, Role, SettlementAction, SettlementStatus } from '@provision/shared';
import { describe, expect, it } from 'vitest';
import {
  allowedActions,
  canEditLines,
  canMoveFrom,
  resolveTransition,
  SETTLEMENT_TRANSITIONS,
  type SettlementFacts,
  transitionsFor,
} from './settlement-transitions';

const S = SettlementStatus;
const ALL_STATUSES = Object.values(SettlementStatus);
const ORIGINS = [null, ObservationOrigin.Area, ObservationOrigin.Control] as const;

const requester = { personId: 10, roles: [Role.General], managedDepartmentId: null };
const manager = { personId: 20, roles: [Role.AreaManager], managedDepartmentId: 3 };
const otherManager = { personId: 21, roles: [Role.AreaManager], managedDepartmentId: 4 };
const control = { personId: 30, roles: [Role.AreaManager, Role.Control], managedDepartmentId: 2 };
const treasury = { personId: 40, roles: [Role.AreaManager, Role.Treasury], managedDepartmentId: 1 };

const facts = (status: number, origin: ObservationOrigin | null = null): SettlementFacts => ({
  status,
  origin,
  requesterId: 10,
  requesterDepartmentId: 3,
});

/** Statuses (with origin) from which the action is valid, as written in dominio.md section 3. */
const valid: [string, string, [number, ObservationOrigin | null][]][] = [
  [
    SettlementAction.Submit,
    'REQUESTER',
    [
      [S.Editing, null],
      [S.Observed, 'AREA'],
    ],
  ],
  [SettlementAction.Edit, 'REQUESTER', [[S.Observed, 'AREA']]],
  [SettlementAction.Approve, 'AREA_MANAGER', [[S.PendingApproval, null]]],
  [SettlementAction.Revert, 'AREA_MANAGER', [[S.Approved, null]]],
  [
    SettlementAction.Send,
    'AREA_MANAGER',
    [
      [S.Approved, null],
      [S.Observed, 'CONTROL'],
    ],
  ],
  [SettlementAction.Return, 'AREA_MANAGER', [[S.Observed, 'CONTROL']]],
] as never;

describe('settlement transition table', () => {
  it.each(valid)('%s is valid only from its documented sources', (action, _actor, sources) => {
    const [transition] = transitionsFor(action as SettlementAction);
    if (!transition) throw new Error(`missing ${action}`);
    for (const status of ALL_STATUSES) {
      for (const origin of ORIGINS) {
        const expected = sources.some(
          ([from, fromOrigin]) => from === status && (fromOrigin === null || fromOrigin === origin),
        );
        expect(canMoveFrom(transition, status, origin), `${action} ${status}/${origin}`).toBe(
          expected,
        );
      }
    }
  });

  it('observes and rejects from 5 (area) and from 6 (Control) with the right origin', () => {
    for (const action of [SettlementAction.Observe, SettlementAction.Reject]) {
      const [area, ctrl] = transitionsFor(action);
      expect(area?.actor).toBe('AREA_MANAGER');
      expect(area?.setsOrigin).toBe(ObservationOrigin.Area);
      expect(area && canMoveFrom(area, S.PendingApproval, null)).toBe(true);
      expect(ctrl?.actor).toBe('CONTROL');
      expect(ctrl?.setsOrigin).toBe(ObservationOrigin.Control);
      expect(ctrl && canMoveFrom(ctrl, S.SentToControl, null)).toBe(true);
    }
  });

  it('leads each transition to the status written in the domain table', () => {
    const target = (action: SettlementAction, index = 0) => transitionsFor(action)[index]?.to;
    expect(target(SettlementAction.Submit)).toBe(S.PendingApproval);
    expect(target(SettlementAction.Edit)).toBe(S.Editing);
    expect(target(SettlementAction.Approve)).toBe(S.Approved);
    expect(target(SettlementAction.Observe)).toBe(S.Observed);
    expect(target(SettlementAction.Reject)).toBe(S.Rejected);
    expect(target(SettlementAction.Revert)).toBe(S.Editing);
    expect(target(SettlementAction.Send)).toBe(S.SentToControl);
    expect(target(SettlementAction.Return)).toBe(S.Editing);
    expect(target(SettlementAction.Authorize)).toBe(S.Authorized);
  });

  it('never leaves a final status', () => {
    for (const status of [S.Rejected, S.Authorized]) {
      for (const origin of ORIGINS) {
        for (const entry of SETTLEMENT_TRANSITIONS) {
          expect(canMoveFrom(entry, status, origin)).toBe(false);
        }
      }
    }
  });

  it('does not let an Observed settlement from Control go back through the area path', () => {
    const submit = transitionsFor(SettlementAction.Submit)[0];
    const edit = transitionsFor(SettlementAction.Edit)[0];
    expect(submit && canMoveFrom(submit, S.Observed, ObservationOrigin.Control)).toBe(false);
    expect(edit && canMoveFrom(edit, S.Observed, ObservationOrigin.Control)).toBe(false);
  });
});

describe('settlement actors', () => {
  it('lets only the requester submit and edit', () => {
    expect(resolveTransition('submit', requester, facts(S.Editing)).kind).toBe('found');
    expect(resolveTransition('submit', manager, facts(S.Editing)).kind).toBe('forbidden');
    expect(resolveTransition('submit', control, facts(S.Editing)).kind).toBe('forbidden');
    const stranger = { ...requester, personId: 11 };
    expect(resolveTransition('submit', stranger, facts(S.Editing)).kind).toBe('forbidden');
  });

  it('lets only the manager of the requester department approve, observe and reject at area level', () => {
    for (const action of ['approve', 'observe', 'reject'] as const) {
      expect(resolveTransition(action, manager, facts(S.PendingApproval)).kind).toBe('found');
      expect(resolveTransition(action, otherManager, facts(S.PendingApproval)).kind).toBe(
        'forbidden',
      );
      expect(resolveTransition(action, requester, facts(S.PendingApproval)).kind).toBe('forbidden');
      expect(resolveTransition(action, treasury, facts(S.PendingApproval)).kind).toBe('forbidden');
    }
  });

  it('lets Control observe and reject only what was sent to it', () => {
    for (const action of ['observe', 'reject'] as const) {
      const found = resolveTransition(action, control, facts(S.SentToControl));
      expect(found.kind === 'found' && found.transition.actor).toBe('CONTROL');
    }
    // Control is also an area manager, but of another department: no area-level rights.
    expect(resolveTransition('approve', control, facts(S.PendingApproval)).kind).toBe('forbidden');
    expect(resolveTransition('observe', manager, facts(S.SentToControl)).kind).toBe('wrong-state');
  });

  it('answers wrong-state when the actor is right but the status is not', () => {
    expect(resolveTransition('approve', manager, facts(S.Editing)).kind).toBe('wrong-state');
    expect(resolveTransition('submit', requester, facts(S.SentToControl)).kind).toBe('wrong-state');
    expect(resolveTransition('send', manager, facts(S.Observed, 'AREA')).kind).toBe('wrong-state');
  });

  it('lists the actions of each person in each state', () => {
    expect(allowedActions(requester, facts(S.Editing))).toEqual(['submit']);
    expect(allowedActions(requester, facts(S.Observed, 'AREA'))).toEqual(['submit', 'edit']);
    expect(allowedActions(requester, facts(S.Observed, 'CONTROL'))).toEqual([]);
    expect(allowedActions(manager, facts(S.PendingApproval))).toEqual([
      'approve',
      'observe',
      'reject',
    ]);
    expect(allowedActions(manager, facts(S.Approved))).toEqual(['revert', 'send']);
    expect(allowedActions(manager, facts(S.Observed, 'CONTROL'))).toEqual(['send', 'return']);
    expect(allowedActions(control, facts(S.SentToControl))).toEqual([
      'observe',
      'reject',
      'authorize',
    ]);
    expect(allowedActions(treasury, facts(S.PendingApproval))).toEqual([]);
  });
});

describe('document editing window', () => {
  it('allows editing documents only in Editing and Observed by the area', () => {
    expect(canEditLines(S.Editing, null)).toBe(true);
    expect(canEditLines(S.Observed, ObservationOrigin.Area)).toBe(true);
    expect(canEditLines(S.Observed, ObservationOrigin.Control)).toBe(false);
    for (const status of [
      S.Approved,
      S.Authorized,
      S.Rejected,
      S.PendingApproval,
      S.SentToControl,
    ]) {
      expect(canEditLines(status, null)).toBe(false);
    }
  });
});
