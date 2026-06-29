import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';

import { ROLES_KEY } from './roles.decorator';

const VALID_ROLES = new Set<string>(Object.values(UserRole));

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user;
    const role = user?.role;
    if (!role || !VALID_ROLES.has(role) || !required.some((r) => r === role)) {
      throw new ForbiddenException('Unauthorized access');
    }
    return true;
  }
}
