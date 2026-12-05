import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';

/** Root module of the API. */
@Module({ imports: [PrismaModule], controllers: [HealthController] })
export class AppModule {}
