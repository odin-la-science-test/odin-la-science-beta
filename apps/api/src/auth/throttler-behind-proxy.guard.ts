import { Injectable, Logger } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * ThrottlerGuard that uses the real client IP even behind a proxy
 * (requires `app.set('trust proxy', true)` in main.ts — Express).
 *
 * When IP extraction fails (misconfigured proxy, exotic transport), all such
 * requests collapse into a single `unknown` bucket. This is the fail-safe
 * direction — it makes throttling *stricter* (aggregated), never bypassable —
 * but it is logged so operators can detect a broken `trust proxy` setup.
 */
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  private readonly extractionLogger = new Logger(ThrottlerBehindProxyGuard.name);

  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const ips = req.ips;
    if (Array.isArray(ips)) {
      const first: unknown = ips[0];
      if (typeof first === 'string') return Promise.resolve(first);
    }
    const ip = req.ip;
    if (typeof ip === 'string') return Promise.resolve(ip);

    this.extractionLogger.warn(
      'Client IP extraction failed; throttling under the shared "unknown" bucket. Check the "trust proxy" / proxy headers configuration.',
    );
    return Promise.resolve('unknown');
  }
}
