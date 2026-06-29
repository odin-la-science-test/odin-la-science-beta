import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrganizationRole } from '../../../common/enums';

// AgDR-0080 — invite by email (the FE collects an email; the service resolves
// it to a user id). Role enum re-exported from common/enums (Prisma re-export,
// AgDR-0067) per CONVENTIONS.md §DTOs.
export const AddOrgMemberSchema = z.strictObject({
  email: z.email(),
  role: z.enum(OrganizationRole),
});

export class AddOrgMemberDto extends createZodDto(AddOrgMemberSchema) {}
