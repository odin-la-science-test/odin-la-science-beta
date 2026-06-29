import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { MycologyController } from './mycology.controller';
import { MycologyService } from './mycology.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [MycologyController],
  providers: [MycologyService],
  exports: [MycologyService],
})
export class MycologyModule {}
