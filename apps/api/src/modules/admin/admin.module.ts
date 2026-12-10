import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminRepository } from './admin.repository';
import { AdminService } from './admin.service';

/** Minimal administration: people, departments and budgets. */
@Module({ controllers: [AdminController], providers: [AdminRepository, AdminService] })
export class AdminModule {}
