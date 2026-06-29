import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Context, initialize, type Unleash, type Variant } from 'unleash-client';

const DISABLED_VARIANT: Variant = {
  name: 'disabled',
  enabled: false,
  feature_enabled: false,
};

/**
 * AgDR-0148 — typed wrapper over the native `unleash-client` SDK (the maintained
 * Unleash Node SDK; the OpenFeature server-side Unleash provider is unpublished,
 * so OpenFeature applies only on the frontend). Every flag used across the app
 * resolves through bool()/variant() with an explicit default, so a renamed or
 * missing flag degrades to a known value instead of silently changing behaviour.
 *
 * Feature flags are optional for OLS: when UNLEASH_URL / UNLEASH_API_TOKEN are
 * unset (local dev, CI, tests) this is a NoOp that returns each caller's
 * default — boot never depends on the flag platform being reachable.
 */
@Injectable()
export class FeatureFlagsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FeatureFlagsService.name);
  private client?: Unleash;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const url = this.config.get<string>('UNLEASH_URL');
    const token = this.config.get<string>('UNLEASH_API_TOKEN');
    if (!url || !token) {
      this.logger.log(
        'Unleash not configured (UNLEASH_URL/UNLEASH_API_TOKEN unset); feature flags resolve to defaults',
      );
      return;
    }

    const client = initialize({
      url,
      appName: this.config.get<string>('OTEL_SERVICE_NAME') ?? 'ols-backend',
      customHeaders: { Authorization: token },
      refreshInterval: 15_000,
    });
    // The client is an EventEmitter: an unhandled 'error' would crash the
    // process. Log it and keep serving defaults until the next successful fetch.
    client.on('error', (err: Error) => this.logger.warn(`Unleash client error: ${err.message}`));
    this.client = client;
  }

  /**
   * Resolve a boolean flag. Returns `defaultValue` when Unleash is unconfigured
   * or has not yet fetched its first toggle set.
   */
  bool(flag: string, defaultValue: boolean, ctx: Context = {}): boolean {
    return this.client?.isEnabled(flag, ctx, defaultValue) ?? defaultValue;
  }

  /**
   * Resolve a multivariate flag. Returns a disabled variant when Unleash is
   * unconfigured.
   */
  variant(flag: string, ctx: Context = {}): Variant {
    return this.client?.getVariant(flag, ctx, DISABLED_VARIANT) ?? DISABLED_VARIANT;
  }

  onModuleDestroy(): void {
    this.client?.destroy();
  }
}
