import { z } from 'zod';

import type { ProjectStatus } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS FORM SCHEMAS — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

const PROJECT_STATUSES = ['DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED'] as const;

export const projectFormSchema = z.object({
  name: z.string().min(1, 'projects.validation.nameRequired'),
  description: z.string().default(''),
  status: z.enum(PROJECT_STATUSES).default('DRAFT'),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
});

export type ProjectFormData = z.infer<typeof projectFormSchema>;

export const milestoneFormSchema = z.object({
  name: z.string().min(1, 'projects.milestone.validation.nameRequired'),
  dueDate: z.string().default(''),
  status: z.enum(PROJECT_STATUSES).default('DRAFT'),
  description: z.string().default(''),
});

export type MilestoneFormData = z.infer<typeof milestoneFormSchema>;

const KANBAN_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;

export const experimentFormSchema = z.object({
  name: z.string().min(1, 'projects.experiment.validation.nameRequired'),
  protocol: z.string().default(''),
  status: z.enum(PROJECT_STATUSES).default('DRAFT'),
  kanbanStatus: z.enum(KANBAN_STATUSES).default('TODO'),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  notes: z.string().default(''),
});

export type ExperimentFormData = z.infer<typeof experimentFormSchema>;

// Type guard to ensure form data status is compatible with ProjectStatus
export function toProjectStatus(status: (typeof PROJECT_STATUSES)[number]): ProjectStatus {
  return status;
}
