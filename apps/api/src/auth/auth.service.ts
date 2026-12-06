import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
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

  private toCurrentUser(person: PersonRecord): CurrentUser {
    const fullName = [person.firstName, person.lastName1, person.lastName2]
      .filter((part): part is string => Boolean(part))
      .join(' ');
    return {
      personId: person.id,
      email: person.email,
      fullName: fullName || null,
      active: person.status === 0,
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
