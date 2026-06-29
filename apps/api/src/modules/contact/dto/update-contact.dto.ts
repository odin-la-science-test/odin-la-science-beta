import { createZodDto } from 'nestjs-zod';

import { CreateContactSchema } from './create-contact.dto';

// AgDR-0065 — Zod DTO. Identical shape to create (every field already optional),
// derived via `.partial()` per the repo idiom rather than re-declared (AgDR-0154
// DRY) — one authoritative representation of the contact contract.
export const UpdateContactSchema = CreateContactSchema.partial();

export class UpdateContactDto extends createZodDto(UpdateContactSchema) {}
