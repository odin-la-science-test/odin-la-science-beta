import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrgDiscount, OrgTier } from '../../../common/enums';

// AgDR-LOCAL-0042 — the SITE_ADMIN manual PRO-provisioning write. Sets the exact
// columns the future Stripe webhook (AgDR-0097) will write. `discount` is always
// required (the LOCAL-0007 invariant that a tier carries a pricing ladder), and
// `paidUntil`, when given, must be a future instant.
export const ProvisionOrganizationSchema = z
  .strictObject({
    tier: z.enum(OrgTier),
    discount: z.enum(OrgDiscount),
    paidUntil: z.iso.datetime().optional(),
  })
  .refine((d) => d.paidUntil === undefined || new Date(d.paidUntil).getTime() > Date.now(), {
    message: 'paidUntil must be a future date',
    path: ['paidUntil'],
  });

export class ProvisionOrganizationDto extends createZodDto(ProvisionOrganizationSchema) {}
