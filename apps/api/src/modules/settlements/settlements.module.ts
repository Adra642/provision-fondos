import { Module } from '@nestjs/common';
import { Clock } from '../../common/time/clock';
import { StorageModule } from '../storage/storage.module';
import { SettlementsController } from './settlements.controller';
import { SettlementsRepository } from './settlements.repository';
import { SettlementsService } from './settlements.service';

/** Settlements: documents, receipts and the approval cycle up to Control de Gestión. */
@Module({
  imports: [StorageModule],
  controllers: [SettlementsController],
  providers: [SettlementsRepository, SettlementsService, Clock],
})
export class SettlementsModule {}
