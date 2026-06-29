import { type ExecutionContext, ForbiddenException } from '@nestjs/common';

import type { PrismaService } from '../prisma/prisma.service';
import { RequiresProForTeamSharingGuard } from './requires-pro-for-team-sharing.guard';

function mockContext(body: unknown, user: { id?: bigint; role?: string } | undefined) {
  const request = { body, user };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

const FREE_USER = { id: 1n, role: 'USER' };
const PRO_ADMIN = { id: 2n, role: 'SITE_ADMIN' };

describe('RequiresProForTeamSharingGuard', () => {
  let findFirst: jest.Mock;
  let guard: RequiresProForTeamSharingGuard;

  beforeEach(() => {
    findFirst = jest.fn();
    const prisma = { organizationMembership: { findFirst } } as unknown as PrismaService;
    guard = new RequiresProForTeamSharingGuard(prisma);
  });

  // ── Free path: PRIVATE / PUBLIC / non-sharing edits never hit the tier lookup ──

  it('allows a PRIVATE collection for a FREE user (single-player, no tier lookup)', async () => {
    await expect(
      guard.canActivate(mockContext({ visibility: 'PRIVATE' }, FREE_USER)),
    ).resolves.toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('allows a PUBLIC collection for a FREE user (publishing/virality stays free)', async () => {
    await expect(guard.canActivate(mockContext({ visibility: 'PUBLIC' }, FREE_USER))).resolves.toBe(
      true,
    );
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('allows a body that does not touch sharing (e.g. a rename)', async () => {
    await expect(guard.canActivate(mockContext({ name: 'x' }, FREE_USER))).resolves.toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
  });

  // ── PRO gate: TEAM visibility / COLLABORATORS|TEAM edit policy ──

  it('blocks TEAM visibility for a FREE user (no PRO membership)', async () => {
    findFirst.mockResolvedValue(null);
    await expect(guard.canActivate(mockContext({ visibility: 'TEAM' }, FREE_USER))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks a COLLABORATORS edit policy for a FREE user', async () => {
    findFirst.mockResolvedValue(null);
    await expect(
      guard.canActivate(mockContext({ editPolicy: 'COLLABORATORS' }, FREE_USER)),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks a TEAM edit policy for a FREE user', async () => {
    findFirst.mockResolvedValue(null);
    await expect(guard.canActivate(mockContext({ editPolicy: 'TEAM' }, FREE_USER))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows TEAM visibility for an ACTIVE member of a PRO org', async () => {
    findFirst.mockResolvedValue({ id: 99n });
    await expect(guard.canActivate(mockContext({ visibility: 'TEAM' }, FREE_USER))).resolves.toBe(
      true,
    );
    expect(findFirst).toHaveBeenCalled();
  });

  it('allows TEAM visibility for a SITE_ADMIN (OLS staff = PRO, no lookup)', async () => {
    await expect(guard.canActivate(mockContext({ visibility: 'TEAM' }, PRO_ADMIN))).resolves.toBe(
      true,
    );
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('blocks TEAM sharing when unauthenticated (no user on the request)', async () => {
    await expect(guard.canActivate(mockContext({ visibility: 'TEAM' }, undefined))).rejects.toThrow(
      ForbiddenException,
    );
  });
});
