import { Injectable } from '@nestjs/common';
import {
  ControlDepartmentName,
  PersonStatus,
  Role,
  TreasuryDepartmentName,
} from '@provision/shared';

/** Facts about a person needed to derive their roles. */
export interface RoleFacts {
  status: number;
  isAdmin: boolean;
  departmentId: number | null;
  /** Name of the department this person manages, if any. */
  managedDepartmentName: string | null;
}

/**
 * The single place that derives domain roles (docs/dominio.md section 1).
 * Business rules: an inactive person has no roles; a manager is Area Manager and,
 * for CONTROL DE GESTION or TESORERIA, also Control or Treasury; a person with a
 * department who neither manages it nor is admin is General (an admin never creates
 * requests, decision 0017); no department and not admin is Pending.
 */
@Injectable()
export class RolesService {
  resolve(facts: RoleFacts): Role[] {
    if (facts.status !== PersonStatus.Active) return [];
    const roles: Role[] = [];
    if (facts.isAdmin) roles.push(Role.Admin);
    if (facts.managedDepartmentName !== null) {
      roles.push(Role.AreaManager);
      if (facts.managedDepartmentName === ControlDepartmentName) roles.push(Role.Control);
      if (facts.managedDepartmentName === TreasuryDepartmentName) roles.push(Role.Treasury);
    } else if (facts.departmentId !== null && !facts.isAdmin) {
      roles.push(Role.General);
    }
    if (roles.length === 0) roles.push(Role.Pending);
    return roles;
  }
}
