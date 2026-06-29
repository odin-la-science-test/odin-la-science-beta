import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateProjectMemberSchema = z.strictObject({
  role: z.enum(['OWNER', 'LEAD', 'CONTRIBUTOR', 'OBSERVER']),
});

export class UpdateProjectMemberDto extends createZodDto(UpdateProjectMemberSchema) {}
