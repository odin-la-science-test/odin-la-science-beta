import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrganizationRole } from '../../../common/enums';

// AgDR-0080 — body of PUT /organizations/:orgId/members/:membershipId/role.
// Role enum re-exported from common/enums (Prisma re-export, AgDR-0067) per
// CONVENTIONS.md §DTOs.
export const UpdateMemberRoleSchema = z.strictObject({
  role: z.enum(OrganizationRole),
});

export class UpdateMemberRoleDto extends createZodDto(UpdateMemberRoleSchema) {}
