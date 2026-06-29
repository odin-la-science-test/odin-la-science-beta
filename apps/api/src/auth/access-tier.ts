import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './jwt.strategy';

export type AccessTier = 'FREE' | 'PRO';

/**
 * A user's effective module-access tier (AgDR-LOCAL-0007). Access is driven by
 * `Organization.tier`, NOT by `User.role` (which is pure access-control since
 * AgDR-LOCAL-0001). PRO if the user is OLS staff (SITE_ADMIN) or an ACTIVE member
 * of any PRO-tier organization; FREE otherwise. Backend-authoritative (OWASP
 * ASVS L2, AgDR-0131) — the frontend never decides this.
 */
export async function effectiveAccessTier(
  prisma: PrismaService,
  user: Pick<AuthUser, 'id' | 'role'>,
): Promise<AccessTier> {
  if (user.role === 'SITE_ADMIN') return 'PRO';
  if (!user.id) return 'FREE';
  const proMembership = await prisma.organizationMembership.findFirst({
    where: {
      userId: user.id,
      status: 'ACTIVE',
      organization: { tier: 'PRO' },
    },
    select: { id: true },
  });
  return proMembership ? 'PRO' : 'FREE';
}
