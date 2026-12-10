import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { type MeResponse, PersonStatus, Role } from '@provision/shared';
import { joinedName } from '../common/people/full-name';
import type { CurrentUser, TokenClaims } from './auth.types';
import { PeopleRepository, type PersonRecord } from './people.repository';
import { RolesService } from './roles.service';

/** Turns verified token claims into the current person, provisioning on first access. */
@Injectable()
export class AuthService {
  constructor(
    private readonly people: PeopleRepository,
    private readonly roles: RolesService,
  ) {}

  /**
   * Finds the person for the Auth user. First access: links the active person with the
   * same email, or creates a person without department (Pending).
   * Errors: UnauthorizedException when the token carries no email for a new user;
   * ConflictException when the email belongs to a person linked to another Auth user.
   */
  async resolveUser(claims: TokenClaims): Promise<CurrentUser> {
    let person = await this.people.findByAuthUserId(claims.sub);
    if (!person) {
      if (!claims.email) throw new UnauthorizedException('Token without email');
      person = await this.people.linkByEmail(claims.sub, claims.email);
      if (!person) {
        if (await this.people.activeEmailExists(claims.email)) {
          throw new ConflictException('This email already belongs to another account');
        }
        person = await this.people.createPending(claims.sub, claims.email);
      }
    }
    return this.toCurrentUser(person);
  }

  /** The person as GET /me answers it. */
  async profile(user: CurrentUser): Promise<MeResponse> {
    return {
      id: user.personId,
      email: user.email,
      fullName: user.fullName,
      active: user.active,
      department:
        user.departmentId !== null && user.departmentName !== null
          ? { id: user.departmentId, name: user.departmentName }
          : null,
      roles: [...user.roles],
      hasSettlements: await this.hasSettlements(user),
    };
  }

  /**
   * Whether settlements concern the person (decision 0020). The Treasury manager takes no
   * part in them: only as Area Manager, so only while someone else is in the department or
   * one of its settlements is still open. Everyone else: always.
   */
  async hasSettlements(user: CurrentUser): Promise<boolean> {
    const { roles, managedDepartmentId, personId } = user;
    if (!roles.includes(Role.Treasury) || roles.includes(Role.Admin)) return true;
    if (managedDepartmentId === null) return true;
    if ((await this.people.countOtherMembers(managedDepartmentId, personId)) > 0) return true;
    return (await this.people.countOpenSettlements(managedDepartmentId)) > 0;
  }

  private toCurrentUser(person: PersonRecord): CurrentUser {
    return {
      personId: person.id,
      email: person.email,
      fullName: joinedName(person) || null,
      active: person.status === PersonStatus.Active,
      isAdmin: person.isAdmin,
      departmentId: person.departmentId,
      departmentName: person.departmentName,
      managedDepartmentId: person.managedDepartmentId,
      roles: this.roles.resolve({
        status: person.status,
        isAdmin: person.isAdmin,
        departmentId: person.departmentId,
        managedDepartmentName: person.managedDepartmentName,
      }),
    };
  }
}
