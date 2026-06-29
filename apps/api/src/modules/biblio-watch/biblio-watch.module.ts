import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { BiblioWatchController } from './biblio-watch.controller';
import { BiblioWatchService } from './biblio-watch.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [BiblioWatchController],
  providers: [BiblioWatchService],
  exports: [BiblioWatchService],
})
export class BiblioWatchModule {}
