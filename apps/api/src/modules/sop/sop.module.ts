import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { SopController } from './sop.controller';
import { SopService } from './sop.service';

@Module({
  imports: [CollectionAccessModule, SignaturesModule],
  controllers: [SopController],
  providers: [SopService],
  exports: [SopService],
})
export class SopModule {}
