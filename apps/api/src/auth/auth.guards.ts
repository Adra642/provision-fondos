import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role, type Role as RoleType } from '@provision/shared';
import { AuthService } from './auth.service';
import { type CurrentUser, TokenVerifier } from './auth.types';
import { ANY_AUTHENTICATED_KEY, IS_PUBLIC_KEY, ROLES_KEY } from './decorators';

interface AuthedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: CurrentUser;
}

/** Global guard: verifies the bearer token and attaches the current person. Errors: 401. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: TokenVerifier,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const header = request.headers.authorization;
    const value = Array.isArray(header) ? header[0] : header;
    if (!value?.startsWith('Bearer ')) throw new UnauthorizedException('Missing bearer token');
    const claims = await this.verifier.verify(value.slice('Bearer '.length));
    request.user = await this.auth.resolveUser(claims);
    return true;
  }
}

/**
 * Global guard, fail-closed: every non-public route must declare `@Roles(...)` or
 * `@AnyAuthenticated()`. Pending and inactive people only reach `@AnyAuthenticated()` routes.
 * Errors: 403.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;
    if (this.reflector.getAllAndOverride<boolean>(ANY_AUTHENTICATED_KEY, targets)) return true;
    const required = this.reflector.getAllAndOverride<RoleType[]>(ROLES_KEY, targets);
    const user = context.switchToHttp().getRequest<AuthedRequest>().user;
    if (!required || required.length === 0 || !user) {
      throw new ForbiddenException('Route does not declare who may call it');
    }
    if (!user.active) throw new ForbiddenException('Inactive account');
    if (user.roles.includes(Role.Pending))
      throw new ForbiddenException('Account pending activation');
    if (!required.some((role) => user.roles.includes(role))) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
