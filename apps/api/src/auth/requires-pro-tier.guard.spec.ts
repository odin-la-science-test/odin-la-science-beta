import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { PrismaService } from '../prisma/prisma.service';
import { RequiresProTierGuard } from './requires-pro-tier.guard';

function ctx(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('RequiresProTierGuard', () => {
  let findFirst: jest.Mock;
  let prisma: PrismaService;
  let reflector: Reflector;

  beforeEach(() => {
    findFirst = jest.fn();
    prisma = { organizationMembership: { findFirst } } as unknown as PrismaService;
    reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined); // no @SkipProTier by default
  });

  const guard = () => new RequiresProTierGuard(prisma, reflector);

  it('allows an ACTIVE member of a PRO org', async () => {
    findFirst.mockResolvedValue({ id: 1n });
    await expect(guard().canActivate(ctx({ id: 1n, role: 'USER' }))).resolves.toBe(true);
  });

  it('allows a SITE_ADMIN without a tier lookup', async () => {
    await expect(guard().canActivate(ctx({ id: 1n, role: 'SITE_ADMIN' }))).resolves.toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('throws for a FREE user (no PRO membership)', async () => {
    findFirst.mockResolvedValue(null);
    await expect(guard().canActivate(ctx({ id: 1n, role: 'USER' }))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws when unauthenticated (no user)', async () => {
    await expect(guard().canActivate(ctx(undefined))).rejects.toThrow(ForbiddenException);
  });

  it('bypasses the tier check on a @SkipProTier route (#231)', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    await expect(guard().canActivate(ctx({ id: 1n, role: 'USER' }))).resolves.toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
  });
});
