import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { DenyGuestGuard } from './deny-guest.guard';

function mockContext(user: { role: string } | undefined) {
  const request = { user };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('DenyGuestGuard', () => {
  let guard: DenyGuestGuard;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [DenyGuestGuard],
    }).compile();
    guard = module.get(DenyGuestGuard);
  });

  it('allows a user with role STUDENT', () => {
    expect(guard.canActivate(mockContext({ role: 'STUDENT' }))).toBe(true);
  });

  it('allows a user with role ADMIN', () => {
    expect(guard.canActivate(mockContext({ role: 'ADMIN' }))).toBe(true);
  });

  it('allows a user with role PROFESSIONAL', () => {
    expect(guard.canActivate(mockContext({ role: 'PROFESSIONAL' }))).toBe(true);
  });

  it('throws ForbiddenException for a GUEST', () => {
    expect(() => guard.canActivate(mockContext({ role: 'GUEST' }))).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException if no user (unauthenticated)', () => {
    expect(() => guard.canActivate(mockContext(undefined))).toThrow(ForbiddenException);
  });
});
