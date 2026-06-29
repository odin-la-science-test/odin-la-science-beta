import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const NotebookBlockTypeValues = [
  'PROJECT',
  'MISSION',
  'MANIP',
  'OBJECTIVE',
  'PRINCIPLE',
  'MATERIAL',
  'RESULT',
  'DISCUSSION',
  'CONCLUSION',
] as const;

// A typed canvas block (AgDR-0065 Zod DTO).
export const CreateBlockSchema = z.strictObject({
  type: z.enum(NotebookBlockTypeValues),
  number: z.int().optional(),
  label: z.string().max(255).optional(),
  content: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});

export class CreateBlockDto extends createZodDto(CreateBlockSchema) {}
