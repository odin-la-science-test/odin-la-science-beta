import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { BacteriologyController } from './bacteriology.controller';
import { BacteriologyService } from './bacteriology.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [BacteriologyController],
  providers: [BacteriologyService],
  exports: [BacteriologyService],
})
export class BacteriologyModule {}
