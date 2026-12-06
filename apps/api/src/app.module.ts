import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { MeController } from './me/me.controller';
import { PrismaModule } from './prisma/prisma.module';

/** Root module of the API. */
@Module({ imports: [PrismaModule, AuthModule], controllers: [HealthController, MeController] })
export class AppModule {}
