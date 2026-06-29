import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { MicroplateController } from './microplate.controller';
import { MicroplateService } from './microplate.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [MicroplateController],
  providers: [MicroplateService],
  exports: [MicroplateService],
})
export class MicroplateModule {}
