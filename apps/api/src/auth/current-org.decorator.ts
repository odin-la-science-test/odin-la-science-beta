import { createParamDecorator, type ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';

/**
 * The caller's active OWNING lab (AgDR-LOCAL-0038) — the organisation that owns any
 * lab/compliance record they create or scope. Resolved by the JWT strategy onto
 * `request.user.activeOrganizationId`; read here synchronously, mirroring
 * `@CurrentUser`. Throws 403 when the caller has no active organisation (a guest, or
 * a user not yet a member of any lab) — the org-owned lab modules require one.
 */
export const CurrentOrg = createParamDecorator((_data: unknown, ctx: ExecutionContext): bigint => {
  const request = ctx.switchToHttp().getRequest<Request>();
  const user = request.user;
  const orgId = user?.activeOrganizationId;
  if (orgId == null) {
    throw new ForbiddenException('No active organisation for this request');
  }
  return orgId;
});

/**
 * Optional variant for guest-readable endpoints (personal modules' GETs): returns
 * `null` instead of throwing when the caller has no active organisation. Used to
 * thread the org into the collection-inheritance resolver (AgDR-LOCAL-0023) without
 * breaking guest reads — a guest simply gets no TEAM-tier inheritance.
 */
export const CurrentOrgOptional = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): bigint | null => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.user?.activeOrganizationId ?? null;
  },
);

/**
 * Normalise the `@CurrentOrgOptional` value into the `orgIds` list the
 * collection-access resolver consumes (AgDR-LOCAL-0023). A guest / org-less
 * caller yields `[]` — only the creator/membership branches can match, i.e. no
 * TEAM-tier inheritance.
 */
export function toOrgIds(org: bigint | null): bigint[] {
  return org == null ? [] : [org];
}

/** The acting caller: active OWNING lab + user id, in one value. */
export interface CurrentActorValue {
  organizationId: bigint;
  userId: bigint;
}

/**
 * Combined `@CurrentOrg` + `@CurrentUser` for write endpoints that need BOTH the
 * owning org and the attribution user but would otherwise blow the 4-parameter
 * budget (max-params) — e.g. a nested-resource create (`plateId` + `childId` +
 * body + actor). Throws 403 when the caller has no active organisation, exactly
 * like `@CurrentOrg`.
 */
export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentActorValue => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request.user;
    const orgId = user?.activeOrganizationId;
    if (orgId == null || user == null) {
      throw new ForbiddenException('No active organisation for this request');
    }
    return { organizationId: orgId, userId: user.id };
  },
);
