import { createClient } from '@keyv/redis';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

@Injectable()
export class RedisHealthIndicator {
  constructor(
    private readonly config: ConfigService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);
    const host = this.config.get<string>('REDIS_HOST', 'localhost');
    const port = this.config.get<number>('REDIS_PORT', 6379);
    const password = this.config.get<string>('REDIS_PASSWORD');

    // Use socket/password options directly — avoids URL parsing failures with
    // special characters in passwords (TypeError: Invalid URL).
    const client = createClient({
      socket: { host, port: Number(port) },
      ...(password ? { password } : {}),
    });
    try {
      await client.connect();
      await client.ping();
      return indicator.up();
    } catch (err) {
      return indicator.down({ message: String(err) });
    } finally {
      await client.quit().catch(() => undefined);
    }
  }
}
