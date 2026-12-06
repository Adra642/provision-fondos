import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard, RolesGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { TokenVerifier } from './auth.types';
import { PeopleRepository } from './people.repository';
import { RolesService } from './roles.service';
import { SupabaseTokenVerifier } from './supabase-token.verifier';

/** Authentication and authorization: token verification, roles and global guards. */
@Global()
@Module({
  providers: [
    PeopleRepository,
    RolesService,
    AuthService,
    { provide: TokenVerifier, useFactory: () => new SupabaseTokenVerifier() },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [RolesService, AuthService],
})
export class AuthModule {}
