import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { VirologyController } from './virology.controller';
import { VirologyService } from './virology.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [VirologyController],
  providers: [VirologyService],
  exports: [VirologyService],
})
export class VirologyModule {}
