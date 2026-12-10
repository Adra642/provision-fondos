import { RequestAction, RequestStatus } from '@provision/shared';
import { type Actor, isActor, type Ownership, type Person } from '../../common/workflow/actors';

export { isActor };

interface Transition {
  action: RequestAction;
  from: readonly RequestStatus[];
  to: RequestStatus;
  actor: Actor;
}

const { Editing, Approved, Delivered, Observed, Rejected, Authorized, Cancelled } = RequestStatus;

/**
 * The single transition table of the funds request (docs/dominio.md section 2).
 * Rejected, Delivered and Cancelled are final: they never appear in `from`.
 * `edit` keeps the request in Editing, or sends an Observed one back to Editing.
 */
export const REQUEST_TRANSITIONS: readonly Transition[] = [
  { action: RequestAction.Edit, from: [Editing, Observed], to: Editing, actor: 'REQUESTER' },
  { action: RequestAction.Approve, from: [Editing, Observed], to: Approved, actor: 'AREA_MANAGER' },
  { action: RequestAction.Observe, from: [Editing, Observed], to: Observed, actor: 'AREA_MANAGER' },
  { action: RequestAction.Reject, from: [Editing, Observed], to: Rejected, actor: 'AREA_MANAGER' },
  { action: RequestAction.Cancel, from: [Editing, Observed], to: Cancelled, actor: 'REQUESTER' },
  { action: RequestAction.Authorize, from: [Approved], to: Authorized, actor: 'CONTROL' },
  { action: RequestAction.Deliver, from: [Authorized], to: Delivered, actor: 'TREASURY' },
];

/** Facts about a request needed to decide state and actor. */
interface RequestFacts extends Ownership {
  status: number;
}

/** The transition for the action, or undefined when the action does not exist. */
export function transitionFor(action: RequestAction): Transition | undefined {
  return REQUEST_TRANSITIONS.find((entry) => entry.action === action);
}

/** True when the transition can start from the status. */
export function canMoveFrom(transition: Transition, status: number): boolean {
  return (transition.from as readonly number[]).includes(status);
}

/** Actions the person could take right now (state and actor only; rules are checked on execution). */
export function allowedActions(user: Person, request: RequestFacts): RequestAction[] {
  return REQUEST_TRANSITIONS.filter(
    (entry) => canMoveFrom(entry, request.status) && isActor(entry.actor, user, request),
  ).map((entry) => entry.action);
}
