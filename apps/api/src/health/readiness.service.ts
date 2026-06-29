import { Injectable, Logger } from '@nestjs/common';

/**
 * AgDR-0072 — readiness flip for graceful shutdown.
 *
 * isReady() returns true as long as the process is serving traffic normally.
 * SIGTERM (see main.ts) calls markNotReady() before app.close() →
 * /health/ready responds 503 → the load balancer stops routing to this
 * backend while in-flight requests drain.
 */
@Injectable()
export class ReadinessService {
  private readonly log = new Logger(ReadinessService.name);
  private ready = true;
  private reason: string | undefined;

  isReady(): boolean {
    return this.ready;
  }

  reasonNotReady(): string | undefined {
    return this.reason;
  }

  markNotReady(reason: string): void {
    if (this.ready) {
      this.log.warn(`Readiness flipped to NOT READY: ${reason}`);
    }
    this.ready = false;
    this.reason = reason;
  }

  markReady(): void {
    this.ready = true;
    this.reason = undefined;
  }
}
