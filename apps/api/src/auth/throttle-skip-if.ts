import type { ExecutionContext } from '@nestjs/common';

/**
 * Build a throttler `skipIf` from a URL predicate (AgDR-0154 DRY).
 *
 * Each named throttler tier in `ThrottlerModule.forRoot` (auth, auth-refresh,
 * sensitive-hour, quickshare-public, search) is scoped to a subset of routes via
 * `skipIf`, and every one repeated the same
 * `context.switchToHttp().getRequest()` + `url ?? routerPath ?? ''` plumbing,
 * varying only in the URL predicate. This centralises that extraction so a tier
 * is one line: `skipIf: skipUnlessUrl((url) => /…/.test(url))`.
 *
 * The closure returns `true` to SKIP the tier, so it returns `!matches`: the
 * tier applies only when the predicate matches.
 */
export function skipUnlessUrl(
  matches: (url: string) => boolean,
): (context: ExecutionContext) => boolean {
  return (context: ExecutionContext): boolean => {
    const req = context.switchToHttp().getRequest<{ url?: string; routerPath?: string }>();
    const url: string = req?.url ?? req?.routerPath ?? '';
    return !matches(url);
  };
}
