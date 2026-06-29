import { Module } from '@nestjs/common';

import { EntityOwnershipResolver } from '../../common/collection/entity-ownership-resolver';
import { CanvasLayoutService } from './canvas-layout.service';
import { EntityLinkController } from './entity-link.controller';
import { EntityLinkService } from './entity-link.service';

@Module({
  controllers: [EntityLinkController],
  providers: [EntityLinkService, CanvasLayoutService, EntityOwnershipResolver],
  exports: [EntityLinkService, EntityOwnershipResolver],
})
export class EntityLinkModule {}
