import { Module } from '@nestjs/common';

import { PhylogenyController } from './phylogeny.controller';
import { PhylogenyService } from './phylogeny.service';

@Module({
  controllers: [PhylogenyController],
  providers: [PhylogenyService],
  exports: [PhylogenyService],
})
export class PhylogenyModule {}
