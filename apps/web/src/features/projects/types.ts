// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS TYPES - Domain types for project management module
// ═══════════════════════════════════════════════════════════════════════════

import type { ProjectMemberRole, ProjectStatus } from '@/api/generated/enums';
import type { ExperimentDtoKanbanStatus } from '@/api/generated/schemas';
// Re-exports enums from the OpenAPI schema — CONVENTIONS.md §9
export type { ProjectStatus }; // NOSONAR typescript:S7763 — type also used locally in this file
export type MemberRole = ProjectMemberRole;
// Backend Prisma enum (Experiment.kanbanStatus) — derived from the generated
// contract, never hardcoded as a union (CONVENTIONS.md §Types generated from the API).
export type KanbanStatus = ExperimentDtoKanbanStatus;

export function getKanbanStatusLabelKey(s: KanbanStatus): string {
  switch (s) {
    case 'TODO':
      return 'projects.experiment.kanban.TODO';
    case 'IN_PROGRESS':
      return 'projects.experiment.kanban.IN_PROGRESS';
    case 'DONE':
      return 'projects.experiment.kanban.DONE';
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type { CreateProjectDtoInitialMembersItem as InitialMemberRequest } from '@/api/generated/schemas';
export type {
  CreateExperimentDto as CreateExperimentRequest,
  CreateMilestoneDto as CreateMilestoneRequest,
  CreateProjectMemberDto as CreateProjectMemberRequest,
  CreateProjectDto as CreateProjectRequest,
  ExperimentDto as Experiment,
  MilestoneDto as Milestone,
  ProjectDto as Project,
  ProjectMemberDto as ProjectMember,
  UserSearchResultDto as PublicUser,
  UpdateExperimentDto as UpdateExperimentRequest,
  UpdateMilestoneDto as UpdateMilestoneRequest,
  UpdateProjectMemberDto as UpdateProjectMemberRequest,
  UpdateProjectDto as UpdateProjectRequest,
} from '@/api/generated/schemas';

/** Translate a ProjectStatus to its i18n key */
export function getProjectStatusKey(status: ProjectStatus): string {
  switch (status) {
    case 'DRAFT':
      return 'projects.status.DRAFT';
    case 'ACTIVE':
      return 'projects.status.ACTIVE';
    case 'COMPLETED':
      return 'projects.status.COMPLETED';
    case 'ARCHIVED':
      return 'projects.status.ARCHIVED';
  }
}

/** Translate a MemberRole to its i18n key */
export function getMemberRoleKey(role: MemberRole): string {
  switch (role) {
    case 'OWNER':
      return 'projects.role.OWNER';
    case 'LEAD':
      return 'projects.role.LEAD';
    case 'CONTRIBUTOR':
      return 'projects.role.CONTRIBUTOR';
    case 'OBSERVER':
      return 'projects.role.OBSERVER';
  }
}
