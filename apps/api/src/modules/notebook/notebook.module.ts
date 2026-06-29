import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { InventoryModule } from '../inventory/inventory.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { NotebookController } from './notebook.controller';
import { NotebookService } from './notebook.service';
import { NotebookCanvasService } from './notebook-canvas.service';

@Module({
  imports: [CollectionAccessModule, SignaturesModule, InventoryModule],
  controllers: [NotebookController],
  providers: [NotebookService, NotebookCanvasService],
  exports: [NotebookService],
})
export class NotebookModule {}
