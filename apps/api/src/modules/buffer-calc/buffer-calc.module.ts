import { Module } from '@nestjs/common';

import { BufferCalcController } from './buffer-calc.controller';
import { BufferCalcService } from './buffer-calc.service';

@Module({
  controllers: [BufferCalcController],
  providers: [BufferCalcService],
  exports: [BufferCalcService],
})
export class BufferCalcModule {}
