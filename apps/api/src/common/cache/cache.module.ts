import { Global, Module } from '@nestjs/common';

import { CacheService } from './cache.service';

/**
 * AgDR-0092 — provides the thin CacheService globally, replacing the
 * `@nestjs/cache-manager` CacheModule.
 */
@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
