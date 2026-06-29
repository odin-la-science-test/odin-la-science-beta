import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { PrismaService } from '../prisma/prisma.service';
import { effectiveAccessTier } from './access-tier';
import { SKIP_PRO_TIER } from './skip-pro-tier.decorator';

/**
 * Gates a resource behind PRO module-access tier (AgDR-LOCAL-0007). Replaces the
 * former `@Roles('PROFESSIONAL', 'ADMIN')` role gate on the LIMS controllers:
 * access is now tier-driven (Organization.tier), not role-driven. Place after
 * JwtAuthGuard (+ DenyGuestGuard) in @UseGuards.
 */
@Injectable()
export class RequiresProTierGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // A route may opt out of PRO-gating via @SkipProTier() — e.g. an invited
    // FREE user accepting/listing on an otherwise PRO-only controller (#231).
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_PRO_TIER, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('Unauthorized access');
    }
    const tier = await effectiveAccessTier(this.prisma, user);
    if (tier !== 'PRO') {
      throw new ForbiddenException('PRO tier required for this resource');
    }
    return true;
  }
}
