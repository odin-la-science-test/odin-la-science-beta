import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { DoiModule } from '../../common/doi/doi.module';
import { ReferenceController } from './reference.controller';
import { ReferenceService } from './reference.service';
import { ReferenceCollectionsController } from './reference-collections.controller';

@Module({
  imports: [CollectionAccessModule, DoiModule],
  controllers: [ReferenceController, ReferenceCollectionsController],
  providers: [ReferenceService],
  exports: [ReferenceService],
})
export class ReferenceModule {}
