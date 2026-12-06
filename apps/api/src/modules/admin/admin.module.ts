import { Module } from '@nestjs/common';
import { Clock } from '../../common/time/clock';
import { AdminController } from './admin.controller';
import { AdminRepository } from './admin.repository';
import { AdminService } from './admin.service';

/** Minimal administration: people, departments and budgets. */
@Module({ controllers: [AdminController], providers: [AdminRepository, AdminService, Clock] })
export class AdminModule {}
