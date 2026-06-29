import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import CircuitBreaker from 'opossum';

export interface CircuitBreakerOptions {
  timeout?: number;
  errorThresholdPercentage?: number;
  resetTimeout?: number;
  volumeThreshold?: number;
}

const DEFAULTS: CircuitBreakerOptions = {
  timeout: 5000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000,
  volumeThreshold: 5,
};

@Injectable()
export class CircuitBreakerService {
  private readonly breakers = new Map<string, CircuitBreaker>();

  constructor(
    @InjectPinoLogger(CircuitBreakerService.name)
    private readonly logger: PinoLogger,
  ) {}

  wrap<T extends unknown[], R>(
    name: string,
    fn: (...args: T) => Promise<R>,
    opts: CircuitBreakerOptions = {},
  ): (...args: T) => Promise<R> {
    if (!this.breakers.has(name)) {
      const breaker = new CircuitBreaker(fn, { ...DEFAULTS, ...opts });

      breaker.on('open', () => this.logger.warn(`[CircuitBreaker] ${name}: OPEN (failing fast)`));
      breaker.on('halfOpen', () =>
        this.logger.info(`[CircuitBreaker] ${name}: HALF-OPEN (testing)`),
      );
      breaker.on('close', () => this.logger.info(`[CircuitBreaker] ${name}: CLOSED (healthy)`));
      breaker.on('fallback', () =>
        this.logger.warn(`[CircuitBreaker] ${name}: fallback triggered`),
      );

      this.breakers.set(name, breaker);
    }

    const breaker = this.breakers.get(name)!;
    // The breaker cache is heterogeneous (different <T, R> per name), so the map
    // erases generics; the breaker was created from `fn: (...args: T) => Promise<R>`
    // above, so its result is sound.
    return (...args: T) => breaker.fire(...args) as Promise<R>;
  }

  getStats(name: string) {
    return this.breakers.get(name)?.stats;
  }
}
