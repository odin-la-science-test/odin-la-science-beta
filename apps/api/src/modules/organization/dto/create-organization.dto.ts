import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { OrganizationType } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enum re-exported from
// common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs — no inline
// literal duplication of the Prisma vocabulary.
export const CreateOrganizationSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.enum(OrganizationType).optional(),
  website: z.string().max(500).optional(),
  // Email of the user who becomes the organization OWNER (admin provisioning).
  ownerEmail: z.email(),
});

export class CreateOrganizationDto extends createZodDto(CreateOrganizationSchema) {}
