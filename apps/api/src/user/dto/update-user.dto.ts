import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
// AgDR-0080 — avatar has its own PUT /users/me/avatar endpoint (UpdateAvatarDto);
// the profile update is name-only.
export const UpdateUserSchema = z.strictObject({
  firstName: z.string().max(255).optional(),
  lastName: z.string().max(255).optional(),
});

export class UpdateUserDto extends createZodDto(UpdateUserSchema) {}
