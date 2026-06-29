import { Module } from '@nestjs/common';

import { OrganizationModule } from '../organization/organization.module';
import { AtlasCatalogBootstrap } from './atlas-catalog.bootstrap';
import { CollectionController } from './collection.controller';
import { CollectionService } from './collection.service';

@Module({
  // OrganizationModule exports OrganizationService, which AtlasCatalogBootstrap needs
  // alongside CollectionService to provision the platform org + system catalogs at
  // startup (AgDR-LOCAL-0046 Stage 1). OrganizationModule does not import
  // CollectionModule, so there is no circular dependency.
  imports: [OrganizationModule],
  controllers: [CollectionController],
  providers: [CollectionService, AtlasCatalogBootstrap],
  exports: [CollectionService],
})
export class CollectionModule {}
