import { RequestAction, RequestStatus, Role } from '@provision/shared';
import { describe, expect, it } from 'vitest';
import {
  allowedActions,
  canMoveFrom,
  isActor,
  REQUEST_TRANSITIONS,
  transitionFor,
} from './request-transitions';

const ALL_STATUSES = Object.values(RequestStatus);
const FINAL = [RequestStatus.Rejected, RequestStatus.Delivered, RequestStatus.Cancelled];
const request = { status: 0, requesterId: 10, requesterDepartmentId: 3 };

const requester = { personId: 10, roles: [Role.General], managedDepartmentId: null };
const manager = { personId: 20, roles: [Role.AreaManager], managedDepartmentId: 3 };
const otherManager = { personId: 21, roles: [Role.AreaManager], managedDepartmentId: 4 };
const control = { personId: 30, roles: [Role.AreaManager, Role.Control], managedDepartmentId: 2 };
const treasury = { personId: 40, roles: [Role.AreaManager, Role.Treasury], managedDepartmentId: 1 };

describe('request transition table', () => {
  const valid: [RequestAction, number[], RequestStatus][] = [
    [RequestAction.Edit, [0, 3], RequestStatus.Editing],
    [RequestAction.Approve, [0, 3], RequestStatus.Approved],
    [RequestAction.Observe, [0, 3], RequestStatus.Observed],
    [RequestAction.Reject, [0, 3], RequestStatus.Rejected],
    [RequestAction.Cancel, [0, 3], RequestStatus.Cancelled],
    [RequestAction.Authorize, [1], RequestStatus.Authorized],
    [RequestAction.Deliver, [5], RequestStatus.Delivered],
  ];

  it.each(valid)('%s is allowed only from %j and leads to %i', (action, sources, target) => {
    const transition = transitionFor(action);
    if (!transition) throw new Error(`missing transition ${action}`);
    expect(transition.to).toBe(target);
    for (const status of ALL_STATUSES) {
      expect(canMoveFrom(transition, status)).toBe(sources.includes(status));
    }
  });

  it('never leaves a final status', () => {
    for (const entry of REQUEST_TRANSITIONS) {
      for (const status of FINAL) expect(canMoveFrom(entry, status)).toBe(false);
    }
  });

  it('has exactly one entry per action', () => {
    const actions = REQUEST_TRANSITIONS.map((entry) => entry.action);
    expect(new Set(actions).size).toBe(actions.length);
  });
});

describe('request actors', () => {
  it('lets only the requester edit and cancel', () => {
    expect(isActor('REQUESTER', requester, request)).toBe(true);
    expect(isActor('REQUESTER', { ...requester, personId: 99 }, request)).toBe(false);
    expect(isActor('REQUESTER', manager, request)).toBe(false);
  });

  it('lets only the manager of the requester department approve, observe and reject', () => {
    expect(isActor('AREA_MANAGER', manager, request)).toBe(true);
    expect(isActor('AREA_MANAGER', otherManager, request)).toBe(false);
    expect(isActor('AREA_MANAGER', control, request)).toBe(false);
    expect(isActor('AREA_MANAGER', requester, request)).toBe(false);
  });

  it('lets only Control authorize and only Treasury deliver', () => {
    expect(isActor('CONTROL', control, request)).toBe(true);
    expect(isActor('CONTROL', manager, request)).toBe(false);
    expect(isActor('TREASURY', treasury, request)).toBe(true);
    expect(isActor('TREASURY', control, request)).toBe(false);
  });

  it('lists the actions available to each person by status', () => {
    expect(allowedActions(requester, request)).toEqual(['edit', 'cancel']);
    expect(allowedActions(manager, request)).toEqual(['approve', 'observe', 'reject']);
    expect(allowedActions(control, { ...request, status: 1 })).toEqual(['authorize']);
    expect(allowedActions(treasury, { ...request, status: 5 })).toEqual(['deliver']);
    expect(allowedActions(requester, { ...request, status: 2 })).toEqual([]);
    expect(allowedActions(manager, { ...request, status: 1 })).toEqual([]);
  });
});
