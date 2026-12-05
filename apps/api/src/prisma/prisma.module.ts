import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Global module that exposes the shared PrismaService. */
@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
