import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '@provision/shared';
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

/** Injects the authenticated person resolved by the JWT guard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserType => {
    return context.switchToHttp().getRequest<{ user: CurrentUserType }>().user;
  },
);
