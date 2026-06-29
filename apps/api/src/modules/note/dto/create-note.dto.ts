import { NoteColor } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0080 — `tags` is an array end-to-end in the contract (matches the read
// DTO's `string[]`); the comma-joined VarChar(500) storage is a service-layer
// detail, guarded here by the joined-length refine.
export const CreateNoteSchema = z.strictObject({
  title: z.string().min(1).max(255),
  content: z.string().optional(),
  color: z.enum(NoteColor).optional(),
  pinned: z.boolean().optional(),
  tags: z
    .array(z.string())
    .refine((arr) => arr.join(',').length <= 500, {
      message: 'Les etiquettes ne doivent pas depasser 500 caracteres',
    })
    .optional(),
  collectionId: z.int().optional(),
});

export class CreateNoteDto extends createZodDto(CreateNoteSchema) {}
