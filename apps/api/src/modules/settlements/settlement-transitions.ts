import { ObservationOrigin, Role, SettlementAction, SettlementStatus } from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';

/** Who may perform a transition. */
export type SettlementActor = 'REQUESTER' | 'AREA_MANAGER' | 'CONTROL';

/** A status, optionally narrowed by who made the last observation. */
export interface SettlementSource {
  status: SettlementStatus;
  origin?: ObservationOrigin;
}

export interface SettlementTransition {
  action: SettlementAction;
  from: readonly SettlementSource[];
  to: SettlementStatus;
  actor: SettlementActor;
  /** Origin stored on the settlement when the transition is an observation or a rejection. */
  setsOrigin?: ObservationOrigin;
}

const { Editing, Approved, Authorized, Observed, Rejected, PendingApproval, SentToControl } =
  SettlementStatus;
const { Area, Control } = ObservationOrigin;

/**
 * The single transition table of the settlement (docs/dominio.md section 3).
 * Rejected and Authorized are final. `authorize` also checks the closing rules (difference
 * limit, budget balance), which live in the service.
 * `observe` and `reject` appear twice: the area manager acts on 5 and Control on 6.
 * A source with an origin only matches an Observed settlement from that origin.
 */
export const SETTLEMENT_TRANSITIONS: readonly SettlementTransition[] = [
  {
    action: SettlementAction.Submit,
    from: [{ status: Editing }, { status: Observed, origin: Area }],
    to: PendingApproval,
    actor: 'REQUESTER',
  },
  {
    action: SettlementAction.Edit,
    from: [{ status: Observed, origin: Area }],
    to: Editing,
    actor: 'REQUESTER',
  },
  {
    action: SettlementAction.Approve,
    from: [{ status: PendingApproval }],
    to: Approved,
    actor: 'AREA_MANAGER',
  },
  {
    action: SettlementAction.Observe,
    from: [{ status: PendingApproval }],
    to: Observed,
    actor: 'AREA_MANAGER',
    setsOrigin: Area,
  },
  {
    action: SettlementAction.Reject,
    from: [{ status: PendingApproval }],
    to: Rejected,
    actor: 'AREA_MANAGER',
    setsOrigin: Area,
  },
  {
    action: SettlementAction.Revert,
    from: [{ status: Approved }],
    to: Editing,
    actor: 'AREA_MANAGER',
  },
  {
    action: SettlementAction.Send,
    from: [{ status: Approved }, { status: Observed, origin: Control }],
    to: SentToControl,
    actor: 'AREA_MANAGER',
  },
  {
    action: SettlementAction.Return,
    from: [{ status: Observed, origin: Control }],
    to: Editing,
    actor: 'AREA_MANAGER',
  },
  {
    action: SettlementAction.Observe,
    from: [{ status: SentToControl }],
    to: Observed,
    actor: 'CONTROL',
    setsOrigin: Control,
  },
  {
    action: SettlementAction.Reject,
    from: [{ status: SentToControl }],
    to: Rejected,
    actor: 'CONTROL',
    setsOrigin: Control,
  },
  {
    action: SettlementAction.Authorize,
    from: [{ status: SentToControl }],
    to: Authorized,
    actor: 'CONTROL',
  },
];

/** Facts about a settlement needed to decide state and actor. */
export interface SettlementFacts {
  status: number;
  origin: ObservationOrigin | null;
  requesterId: number;
  requesterDepartmentId: number | null;
}

type Person = Pick<CurrentUser, 'personId' | 'roles' | 'managedDepartmentId'>;

/** Every transition registered for the action (one or two, see the table). */
export function transitionsFor(action: SettlementAction): SettlementTransition[] {
  return SETTLEMENT_TRANSITIONS.filter((entry) => entry.action === action);
}

/** True when the transition can start from the status and origin. */
export function canMoveFrom(
  transition: SettlementTransition,
  status: number,
  origin: ObservationOrigin | null,
): boolean {
  return transition.from.some(
    (source) =>
      source.status === status &&
      (source.origin === undefined || (status === Observed && source.origin === origin)),
  );
}

/**
 * Whether the person is the actor the transition requires.
 * Business rule: only the requester submits or edits; only the manager of the requester's
 * department approves, observes or rejects at area level and handles Control's
 * observations; only Control observes or rejects what was sent to it.
 */
export function isActor(
  actor: SettlementActor,
  user: Person,
  settlement: SettlementFacts,
): boolean {
  switch (actor) {
    case 'REQUESTER':
      return user.personId === settlement.requesterId && user.roles.includes(Role.General);
    case 'AREA_MANAGER':
      return (
        user.roles.includes(Role.AreaManager) &&
        user.managedDepartmentId !== null &&
        user.managedDepartmentId === settlement.requesterDepartmentId
      );
    case 'CONTROL':
      return user.roles.includes(Role.Control);
  }
}

/** Result of looking for the transition a person asks for. */
export type Resolution =
  | { kind: 'found'; transition: SettlementTransition }
  | { kind: 'forbidden' }
  | { kind: 'wrong-state' };

/** Picks the transition for the action: actor first (403), then state (409). */
export function resolveTransition(
  action: SettlementAction,
  user: Person,
  settlement: SettlementFacts,
): Resolution {
  const asActor = transitionsFor(action).filter((entry) => isActor(entry.actor, user, settlement));
  if (asActor.length === 0) return { kind: 'forbidden' };
  const match = asActor.find((entry) => canMoveFrom(entry, settlement.status, settlement.origin));
  return match ? { kind: 'found', transition: match } : { kind: 'wrong-state' };
}

/** Actions the person could take right now (state and actor only; rules run on execution). */
export function allowedActions(user: Person, settlement: SettlementFacts): SettlementAction[] {
  const actions = SETTLEMENT_TRANSITIONS.filter(
    (entry) =>
      canMoveFrom(entry, settlement.status, settlement.origin) &&
      isActor(entry.actor, user, settlement),
  ).map((entry) => entry.action);
  return [...new Set(actions)];
}

/**
 * Whether the requester may add or remove documents: only in Editing or Observed by the
 * area (docs/dominio.md section 3).
 */
export function canEditLines(status: number, origin: ObservationOrigin | null): boolean {
  return status === Editing || (status === Observed && origin === Area);
}
