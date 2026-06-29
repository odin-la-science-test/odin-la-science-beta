import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { CellCultureController } from './cell-culture.controller';
import { CellCultureService } from './cell-culture.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [CellCultureController],
  providers: [CellCultureService],
  exports: [CellCultureService],
})
export class CellCultureModule {}
