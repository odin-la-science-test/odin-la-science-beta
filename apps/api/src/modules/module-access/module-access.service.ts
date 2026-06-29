import { Injectable } from '@nestjs/common';

import { type AccessTier, effectiveAccessTier } from '../../auth/access-tier';
import type { AuthUser } from '../../auth/jwt.strategy';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ModuleAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A user's effective module-access tier (AgDR-LOCAL-0007) — tier-driven, not
   * role-driven. Thin wrapper over {@link effectiveAccessTier} so the controller
   * never touches PrismaService directly (AgDR-0067, dependency-cruiser
   * `no-controller-to-prisma`).
   */
  getEffectiveAccessTier(user: Pick<AuthUser, 'id' | 'role'>): Promise<AccessTier> {
    return effectiveAccessTier(this.prisma, user);
  }
}
