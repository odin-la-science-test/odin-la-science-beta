import { Module } from '@nestjs/common';

import { CellCountController } from './cell-count.controller';
import { CellCountService } from './cell-count.service';

@Module({
  controllers: [CellCountController],
  providers: [CellCountService],
  exports: [CellCountService],
})
export class CellCountModule {}
