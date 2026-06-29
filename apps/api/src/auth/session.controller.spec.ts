import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Request } from 'express';

import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './jwt.strategy';
import { SessionController } from './session.controller';

const baseUser: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 'current-session',
};

function mockReq(overrides: { user?: AuthUser } = {}): Request {
  const req: { user: AuthUser } = { user: overrides.user ?? baseUser };
  return req as unknown as Request;
}

const mockPrisma = {
  userSession: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
};

async function buildController(): Promise<SessionController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [SessionController],
    providers: [{ provide: PrismaService, useValue: mockPrisma }],
  }).compile();
  return module.get(SessionController);
}

describe('SessionController', () => {
  let controller: SessionController;

  const session = {
    id: 'sess-1',
    userId: 1n,
    deviceInfo: 'Chrome',
    ipAddress: '127.0.0.1',
    lastActiveAt: new Date(),
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  // list

  it('list returns active sessions', async () => {
    mockPrisma.userSession.findMany.mockResolvedValue([session]);
    const result = await controller.list(mockReq());
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.id).toBe('sess-1');
    expect(result.data[0]!.current).toBe(false);
  });

  it('list marks the current session', async () => {
    mockPrisma.userSession.findMany.mockResolvedValue([{ ...session, id: 'current-session' }]);
    const result = await controller.list(mockReq());
    expect(result.data[0]!.current).toBe(true);
  });

  it('list throws ForbiddenException for a guest', async () => {
    await expect(
      controller.list(
        mockReq({
          user: {
            id: 0n,
            email: '',
            role: 'GUEST',
            isGuest: true,
            sessionId: '',
          },
        }),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  // revoke

  it('revoke soft-revokes the session if it belongs to the user', async () => {
    mockPrisma.userSession.findUnique.mockResolvedValue(session);
    mockPrisma.userSession.update.mockResolvedValue(undefined);
    await controller.revoke('sess-1', mockReq());
    expect(mockPrisma.userSession.update).toHaveBeenCalledWith({
      where: { id: 'sess-1' },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('revoke throws NotFoundException if session is not found', async () => {
    mockPrisma.userSession.findUnique.mockResolvedValue(null);
    await expect(controller.revoke('unknown', mockReq())).rejects.toThrow(NotFoundException);
  });

  it('revoke throws ForbiddenException if session belongs to another user', async () => {
    mockPrisma.userSession.findUnique.mockResolvedValue({
      ...session,
      userId: 99n,
    });
    await expect(controller.revoke('sess-1', mockReq())).rejects.toThrow(ForbiddenException);
  });

  // revokeOthers

  it('revokeOthers soft-revokes all active sessions except the current one', async () => {
    mockPrisma.userSession.updateMany.mockResolvedValue({ count: 2 });
    await controller.revokeOthers(mockReq());
    expect(mockPrisma.userSession.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 1n,
        id: { not: 'current-session' },
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
