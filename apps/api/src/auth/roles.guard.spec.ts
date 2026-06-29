import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';

import { RolesGuard } from './roles.guard';

function mockContext(role: string | undefined, requiredRoles: UserRole[] | undefined) {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(requiredRoles),
  } as unknown as Reflector;

  const request = { user: role !== undefined ? { role } : undefined };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;

  return { reflector, context };
}

describe('RolesGuard', () => {
  it('allows through if no role is required (@Roles not used)', async () => {
    const { reflector, context } = mockContext('USER', undefined);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows through if the role matches', async () => {
    const { reflector, context } = mockContext('SITE_ADMIN', [UserRole.SITE_ADMIN]);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(guard.canActivate(context)).toBe(true);
  });

  it("allows through if multiple roles are accepted and the user's role is one of them", async () => {
    const { reflector, context } = mockContext('USER', [UserRole.SITE_ADMIN, UserRole.USER]);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException if the role is insufficient (STUDENT vs ADMIN required)', async () => {
    const { reflector, context } = mockContext('USER', [UserRole.SITE_ADMIN]);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException if no user in the request', async () => {
    const { reflector, context } = mockContext(undefined, [UserRole.SITE_ADMIN]);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException if the role is not a valid UserRole value', async () => {
    const { reflector, context } = mockContext('SUPER_ADMIN', [UserRole.SITE_ADMIN]);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('allows through with an empty role list', async () => {
    const { reflector, context } = mockContext('SITE_ADMIN', []);
    const module = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const guard = module.get(RolesGuard);
    expect(guard.canActivate(context)).toBe(true);
  });
});
