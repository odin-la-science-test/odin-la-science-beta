import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const PROJECT_ROLES = ['OWNER', 'LEAD', 'CONTRIBUTOR', 'OBSERVER'] as const;

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateProjectMemberSchema = z.strictObject({
  userId: z.number(),
  role: z.enum(PROJECT_ROLES).optional(),
});

export class CreateProjectMemberDto extends createZodDto(CreateProjectMemberSchema) {}
