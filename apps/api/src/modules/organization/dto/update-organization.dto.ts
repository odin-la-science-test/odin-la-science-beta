import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrganizationType } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enum re-exported from
// common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs.
export const UpdateOrganizationSchema = z.strictObject({
  name: z.string().max(255).optional(),
  description: z.string().optional(),
  type: z.enum(OrganizationType).optional(),
  website: z.string().max(500).optional(),
});

export class UpdateOrganizationDto extends createZodDto(UpdateOrganizationSchema) {}
