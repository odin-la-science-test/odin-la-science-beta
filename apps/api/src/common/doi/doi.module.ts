import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { DoiLookupService } from './doi-lookup.service';

// AgDR-LOCAL-0019 — the DOI lookup adapter. CacheService + CircuitBreakerService
// are @Global(); only HttpModule (axios, AgDR-0052) is imported here.
@Module({
  imports: [HttpModule],
  providers: [DoiLookupService],
  exports: [DoiLookupService],
})
export class DoiModule {}
