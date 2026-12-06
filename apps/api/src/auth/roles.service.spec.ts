import { PersonStatus, Role } from '@provision/shared';
import { describe, expect, it } from 'vitest';
import { RolesService } from './roles.service';

const service = new RolesService();
const base = {
  status: PersonStatus.Active,
  isAdmin: false,
  departmentId: 3,
  managedDepartmentName: null,
};

describe('RolesService', () => {
  it('gives General to an active person who does not manage their department', () => {
    expect(service.resolve(base)).toEqual([Role.General]);
  });

  it('gives Area Manager only to the manager of a regular department', () => {
    expect(service.resolve({ ...base, managedDepartmentName: 'COMERCIAL' })).toEqual([
      Role.AreaManager,
    ]);
  });

  it('adds Control for the manager of CONTROL DE GESTION', () => {
    expect(service.resolve({ ...base, managedDepartmentName: 'CONTROL DE GESTION' })).toEqual([
      Role.AreaManager,
      Role.Control,
    ]);
  });

  it('adds Treasury for the manager of TESORERIA', () => {
    expect(service.resolve({ ...base, managedDepartmentName: 'TESORERIA' })).toEqual([
      Role.AreaManager,
      Role.Treasury,
    ]);
  });

  it('keeps Admin next to General for an admin who is a plain member', () => {
    expect(service.resolve({ ...base, isAdmin: true })).toEqual([Role.Admin, Role.General]);
  });

  it('marks a person without department as Pending', () => {
    expect(service.resolve({ ...base, departmentId: null })).toEqual([Role.Pending]);
  });

  it('does not mark an admin without department as Pending', () => {
    expect(service.resolve({ ...base, departmentId: null, isAdmin: true })).toEqual([Role.Admin]);
  });

  it('gives no roles to an inactive person, even an admin manager', () => {
    expect(
      service.resolve({
        status: PersonStatus.Inactive,
        isAdmin: true,
        departmentId: 1,
        managedDepartmentName: 'TESORERIA',
      }),
    ).toEqual([]);
  });
});
