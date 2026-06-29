import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../prisma/prisma.service';
import { JwtStrategy } from './jwt.strategy';

const mockConfig = { get: jest.fn().mockReturnValue('test-secret') };
const mockPrisma = {
  user: { findFirst: jest.fn() },
  userSession: { findFirst: jest.fn(), update: jest.fn().mockResolvedValue({}) },
  organizationMembership: { findFirst: jest.fn() },
};

describe('JwtStrategy.validate', () => {
  let strategy: JwtStrategy;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: ConfigService, useValue: mockConfig },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    strategy = module.get(JwtStrategy);
  });

  it('returns a guest AuthUser without accessing Prisma', async () => {
    const result = await strategy.validate({
      sub: 'guest-uuid',
      role: 'GUEST',
      isGuest: true,
    });
    expect(result.isGuest).toBe(true);
    expect(result.role).toBe('GUEST');
    expect(result.id).toBe(0n);
    expect(mockPrisma.userSession.findFirst).not.toHaveBeenCalled();
  });

  it('returns a complete AuthUser for an existing active session', async () => {
    mockPrisma.userSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      lastActiveAt: new Date(), // fresh → no activity stamp this request
      user: { id: 42n, email: 'test@ols.fr', role: 'STUDENT' },
    });
    mockPrisma.organizationMembership.findFirst.mockResolvedValue({
      organizationId: 1n,
    });
    const result = await strategy.validate({
      sub: '42',
      role: 'STUDENT',
      sessionId: 'sess-1',
    });
    expect(result.id).toBe(42n);
    expect(result.email).toBe('test@ols.fr');
    expect(result.role).toBe('STUDENT');
    expect(result.sessionId).toBe('sess-1');
    expect(result.isGuest).toBe(false);
    expect(result.activeOrganizationId).toBe(1n);
    // AgDR-0186: a session active < 1 min ago is NOT re-stamped (write throttle).
    expect(mockPrisma.userSession.update).not.toHaveBeenCalled();
    expect(mockPrisma.userSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'sess-1', userId: 42n }),
        include: { user: true },
      }),
    );
    expect(mockPrisma.organizationMembership.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: 42n, status: 'ACTIVE' }),
      }),
    );
  });

  it('returns activeOrganizationId undefined when the user has no active membership', async () => {
    mockPrisma.userSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      lastActiveAt: new Date(),
      user: { id: 42n, email: 'test@ols.fr', role: 'STUDENT' },
    });
    mockPrisma.organizationMembership.findFirst.mockResolvedValue(null);
    const result = await strategy.validate({
      sub: '42',
      role: 'STUDENT',
      sessionId: 'sess-1',
    });
    expect(result.activeOrganizationId).toBeUndefined();
  });

  it('stamps lastActiveAt (AgDR-0186) when the session was last active over a minute ago', async () => {
    mockPrisma.userSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      lastActiveAt: new Date(Date.now() - 5 * 60_000), // 5 min ago → stamp
      user: { id: 42n, email: 'test@ols.fr', role: 'STUDENT' },
    });
    mockPrisma.organizationMembership.findFirst.mockResolvedValue(null);
    await strategy.validate({ sub: '42', role: 'STUDENT', sessionId: 'sess-1' });
    expect(mockPrisma.userSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sess-1' },
        data: expect.objectContaining({ lastActiveAt: expect.any(Date) }),
      }),
    );
  });

  it('throws UnauthorizedException if the session is not found or expired', async () => {
    mockPrisma.userSession.findFirst.mockResolvedValue(null);
    await expect(
      strategy.validate({
        sub: '99999',
        role: 'STUDENT',
        sessionId: 'invalid-sess',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException if sessionId is absent from the payload', async () => {
    await expect(strategy.validate({ sub: '42', role: 'STUDENT' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(mockPrisma.userSession.findFirst).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException if session.user is null', async () => {
    mockPrisma.userSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      user: null,
    });
    await expect(
      strategy.validate({ sub: '42', role: 'STUDENT', sessionId: 'sess-1' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException if sub is not parsable as a BigInt', async () => {
    await expect(
      strategy.validate({
        sub: 'not-a-number',
        role: 'STUDENT',
        sessionId: 'sess-1',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(mockPrisma.userSession.findFirst).not.toHaveBeenCalled();
  });
});
