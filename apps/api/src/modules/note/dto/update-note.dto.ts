import { createZodDto } from 'nestjs-zod';

import { CreateNoteSchema } from './create-note.dto';

// AgDR-0065 — Update mirrors Create with every field optional (.partial()), so
// the validation constraints (title min(1)/max(255), the tags joined-length
// refine, collectionId as int) stay in lockstep with Create and cannot drift.
// Previously hand-coded, which had silently dropped title's min(1) and widened
// collectionId from int to number (#187).
export const UpdateNoteSchema = CreateNoteSchema.partial();

export class UpdateNoteDto extends createZodDto(UpdateNoteSchema) {}
