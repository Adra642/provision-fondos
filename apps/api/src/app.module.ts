import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { MeController } from './me/me.controller';
import { AdminModule } from './modules/admin/admin.module';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { ReportsModule } from './modules/reports/reports.module';
import { RequestsModule } from './modules/requests/requests.module';
import { SettlementsModule } from './modules/settlements/settlements.module';
import { PrismaModule } from './prisma/prisma.module';

/** Root module of the API. */
@Module({
  imports: [
    PrismaModule,
    AuthModule,
    RequestsModule,
    SettlementsModule,
    ReportsModule,
    CatalogsModule,
    AdminModule,
  ],
  controllers: [HealthController, MeController],
})
export class AppModule {}
