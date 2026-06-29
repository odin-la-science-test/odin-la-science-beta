import { createZodDto } from 'nestjs-zod';

import { CreateNotebookSchema } from './create-notebook.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateNotebookSchema = CreateNotebookSchema.partial();
export class UpdateNotebookDto extends createZodDto(UpdateNotebookSchema) {}
