import { Module } from '@nestjs/common';
import { Clock } from '../../common/time/clock';
import { RequestsController } from './requests.controller';
import { RequestsRepository } from './requests.repository';
import { RequestsService } from './requests.service';

/** Funds requests: lifecycle, budget check and delivery. */
@Module({
  controllers: [RequestsController],
  providers: [RequestsRepository, RequestsService, Clock],
})
export class RequestsModule {}
