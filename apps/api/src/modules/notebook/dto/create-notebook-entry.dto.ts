import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// Exported enums kept (service/controller import them).
export enum NotebookEntryTemplateDto {
  PROTOCOL = 'PROTOCOL',
  OBSERVATION = 'OBSERVATION',
  RESULT = 'RESULT',
  BLANK = 'BLANK',
}

export enum NotebookEntryStatusDto {
  DRAFT = 'DRAFT',
  IN_REVIEW = 'IN_REVIEW',
  SIGNED = 'SIGNED',
}

export enum AlertPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

// AgDR-0080 — `tags` is an array end-to-end in the contract (matches the read
// DTO's `string[]`); the comma-joined VarChar(500) storage is a service-layer
// detail, guarded here by the joined-length refine. linkedEquipmentIds typed to
// its declared number[].
export const CreateNotebookEntrySchema = z.strictObject({
  title: z.string().min(1).max(255).describe("Titre de l'entree"),
  content: z.string().optional(),
  entryDate: isoDateString.describe("Date de l'entree"),
  tags: z
    .array(z.string())
    .refine((arr) => arr.join(',').length <= 500, {
      message: 'Les etiquettes ne doivent pas depasser 500 caracteres',
    })
    .optional()
    .describe('Etiquettes'),
  template: z.enum(NotebookEntryTemplateDto).optional(),
  status: z.enum(NotebookEntryStatusDto).optional(),
  projectId: z.int().optional(),
  assigneeId: z.int().optional(),
  alertPriority: z.enum(AlertPriorityDto).optional(),
  dueDate: isoDateString.optional(),
  linkedEquipmentIds: z.array(z.int()).optional(),
  sopId: z.int().optional(),
});

export class CreateNotebookEntryDto extends createZodDto(CreateNotebookEntrySchema) {}
