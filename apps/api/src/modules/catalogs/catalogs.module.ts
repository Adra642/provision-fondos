import { Module } from '@nestjs/common';
import { CatalogsController } from './catalogs.controller';
import { CatalogsRepository } from './catalogs.repository';
import { CatalogsService } from './catalogs.service';

/** Administration of document types, expense types and system parameters. */
@Module({
  controllers: [CatalogsController],
  providers: [CatalogsRepository, CatalogsService],
})
export class CatalogsModule {}
