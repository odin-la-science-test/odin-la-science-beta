import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

import { PrismaService } from '../prisma/prisma.service';
import { effectiveAccessTier } from './access-tier';

/**
 * Gates TEAM-level collection sharing behind PRO (AgDR-LOCAL-0028 — "Shared team
 * collections, co-edit, roles" = PRO; the OLS instance of the AgDR-0216
 * action-axis freemium gate). PRIVATE stays free (single-player) and PUBLIC stays
 * free (opt-in publishing / virality — never gated, per LOCAL-0028 + LOCAL-0023);
 * only turning a collection into a team-collaboration surface — TEAM visibility,
 * or a COLLABORATORS / TEAM edit policy — requires PRO.
 *
 * Reads the request body: guards run before the validation pipe, so the values
 * are raw — they are re-validated by the Zod DTO before any persistence, so this
 * is a gate, never the source of truth for the stored value. Mirror of
 * `RequiresProTierGuard`; place after JwtAuthGuard (+ DenyGuestGuard).
 */
@Injectable()
export class RequiresProForTeamSharingGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const body = (req.body ?? {}) as { visibility?: unknown; editPolicy?: unknown };

    const widensToTeam =
      body.visibility === 'TEAM' ||
      body.editPolicy === 'TEAM' ||
      body.editPolicy === 'COLLABORATORS';
    // PRIVATE / PUBLIC (or a body that doesn't touch sharing) stays free — no tier
    // lookup needed for the common single-player / publish path.
    if (!widensToTeam) {
      return true;
    }

    const user = req.user;
    if (!user) {
      throw new ForbiddenException('Unauthorized access');
    }
    const tier = await effectiveAccessTier(this.prisma, user);
    if (tier !== 'PRO') {
      throw new ForbiddenException('PRO tier required to share a collection with your team');
    }
    return true;
  }
}
