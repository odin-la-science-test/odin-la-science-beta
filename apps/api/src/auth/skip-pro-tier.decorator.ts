import { SetMetadata } from '@nestjs/common';

export const SKIP_PRO_TIER = 'skipProTier';

/**
 * Exempts a single route from the class-level `RequiresProTierGuard`.
 *
 * NestJS stacks method-level guards on top of class-level ones (it does not
 * replace them), so a PRO-gated controller cannot open one route just by adding
 * `@UseGuards()`. This metadata flag, read by `RequiresProTierGuard` via the
 * Reflector, is the supported escape hatch — e.g. an invited FREE user must be
 * able to list their orgs and accept an invitation on an otherwise PRO-only
 * `OrganizationController` (#231).
 */
export const SkipProTier = () => SetMetadata(SKIP_PRO_TIER, true);
