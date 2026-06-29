import { Module } from '@nestjs/common';

import { CollectionAccessResolver } from './collection-access.resolver';

/**
 * Provides the shared {@link CollectionAccessResolver} that makes collection
 * sharing propagate to records (AgDR-LOCAL-0023). Imported by every
 * collection-carrying feature module so its service can union collection-inherited
 * access into the record reads/writes. `PrismaModule` is `@Global`, so this module
 * needs no imports.
 */
@Module({
  providers: [CollectionAccessResolver],
  exports: [CollectionAccessResolver],
})
export class CollectionAccessModule {}
