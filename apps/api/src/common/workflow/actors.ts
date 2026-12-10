import { Role } from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';

/** Who may perform a transition. */
export type Actor = 'REQUESTER' | 'AREA_MANAGER' | 'CONTROL' | 'TREASURY';

export type Person = Pick<CurrentUser, 'personId' | 'roles' | 'managedDepartmentId'>;

/** Who a request or settlement belongs to. */
export interface Ownership {
  requesterId: number;
  requesterDepartmentId: number | null;
}

/**
 * Whether the person is the actor a transition requires.
 * Business rule: the requester is the owner with the General role; the area manager is the
 * manager of the requester's department; Control and Treasury act on every department.
 */
export function isActor(actor: Actor, user: Person, record: Ownership): boolean {
  switch (actor) {
    case 'REQUESTER':
      return user.personId === record.requesterId && user.roles.includes(Role.General);
    case 'AREA_MANAGER':
      return (
        user.roles.includes(Role.AreaManager) &&
        user.managedDepartmentId !== null &&
        user.managedDepartmentId === record.requesterDepartmentId
      );
    case 'CONTROL':
      return user.roles.includes(Role.Control);
    case 'TREASURY':
      return user.roles.includes(Role.Treasury);
  }
}
