import { Global, Module } from '@nestjs/common';

import { FeatureFlagsService } from './feature-flags.service';

/**
 * AgDR-0148 — provides the feature-flag evaluator globally (server-side native
 * `unleash-client` SDK), like OLS's other cross-cutting global modules
 * (AuditModule, AnalyticsModule). Frontend evaluation via OpenFeature + Unleash
 * Edge is a separate chunk; this is the backend half.
 */
@Global()
@Module({
  providers: [FeatureFlagsService],
  exports: [FeatureFlagsService],
})
export class FeatureFlagsModule {}
