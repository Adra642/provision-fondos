import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { MeResponse } from '@provision/shared';
import { AuthService } from '../auth/auth.service';
import type { CurrentUser as CurrentUserType } from '../auth/auth.types';
import { AnyAuthenticated, CurrentUser } from '../auth/decorators';

/** Profile of the signed-in person. */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly auth: AuthService) {}

  /** Returns the person and their roles. Any authenticated account may call it, even Pending. */
  @Get()
  @AnyAuthenticated()
  @ApiOperation({ summary: 'Profile and roles of the current person' })
  async me(@CurrentUser() user: CurrentUserType): Promise<MeResponse> {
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
      hasSettlements: await this.auth.hasSettlements(user),
    };
  }
}
