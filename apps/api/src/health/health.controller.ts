import { Controller, Get } from '@nestjs/common';

/** Liveness endpoint used by the hosting platform. */
@Controller('health')
export class HealthController {
  /** Reports that the process is running. Database check arrives in phase 1. */
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
