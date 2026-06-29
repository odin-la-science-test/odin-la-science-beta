import { createZodDto } from 'nestjs-zod';

import { CreateNotebookEntrySchema } from './create-notebook-entry.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateNotebookEntrySchema = CreateNotebookEntrySchema.partial();
export class UpdateNotebookEntryDto extends createZodDto(UpdateNotebookEntrySchema) {}
