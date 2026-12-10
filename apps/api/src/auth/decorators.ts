import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '@provision/shared';
import type { CurrentUser as CurrentUserType } from './auth.types';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const ANY_AUTHENTICATED_KEY = 'anyAuthenticated';

/** Route needs no token (health check only). */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

/** Route needs a valid token but no particular role (for example GET /me). */
export const AnyAuthenticated = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ANY_AUTHENTICATED_KEY, true);

/** Route is allowed only to people holding at least one of the roles. */
export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

/** Every role that takes part in funds requests. */
export const BUSINESS_ROLES = [
  Role.General,
  Role.AreaManager,
  Role.Control,
  Role.Treasury,
  Role.Admin,
] as const;

/** Treasury takes no part in settlements (decision 0020). */
export const SETTLEMENT_ROLES = [Role.General, Role.AreaManager, Role.Control, Role.Admin] as const;

/** Injects the authenticated person resolved by the JWT guard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserType => {
    return context.switchToHttp().getRequest<{ user: CurrentUserType }>().user;
  },
);
