import {
  projectControllerBatchDelete,
  projectControllerCreate,
  projectControllerCreateExperiment,
  projectControllerCreateMember,
  projectControllerCreateMilestone,
  projectControllerDelete,
  projectControllerDeleteExperiment,
  projectControllerDeleteMember,
  projectControllerDeleteMilestone,
  projectControllerFindAll,
  projectControllerFindAllExperiments,
  projectControllerFindAllMembers,
  projectControllerFindAllMilestones,
  projectControllerFindById,
  projectControllerFindExperimentById,
  projectControllerFindMilestoneById,
  projectControllerRestore,
  projectControllerSearch,
  projectControllerSearchExperiments,
  projectControllerSearchMilestones,
  projectControllerUpdate,
  projectControllerUpdateExperiment,
  projectControllerUpdateMember,
  projectControllerUpdateMilestone,
} from '@/api/generated/projects/projects';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateExperimentRequest,
  CreateMilestoneRequest,
  CreateProjectMemberRequest,
  CreateProjectRequest,
  Experiment,
  Milestone,
  Project,
  ProjectMember,
  UpdateExperimentRequest,
  UpdateMilestoneRequest,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS API — backed by the orval-generated client (AgDR-0080)
//
// Project via orvalCrudApi; members/milestones/experiments are sub-resources
// scoped to a projectId (manual, like notebook entries). ProjectDto now carries
// member/milestone/experiment counts, and ExperimentDto an assigneeName — both
// read by the FE but previously never sent (computed via Prisma `_count` + a
// batched assignee lookup). User search lives on the users controller.
// ═══════════════════════════════════════════════════════════════════════════

export const projectsApi = orvalCrudApi<Project, CreateProjectRequest, UpdateProjectRequest>({
  getAll: () => projectControllerFindAll().then((r) => r.data),
  getById: (id) => projectControllerFindById(id),
  search: (query) => projectControllerSearch({ query }).then((r) => r.data),
  create: (data) => projectControllerCreate(data),
  update: (id, data) => projectControllerUpdate(id, data),
  delete: (id) => projectControllerDelete(id),
  restore: (id) => projectControllerRestore(id),
  batchDelete: (ids) => projectControllerBatchDelete({ ids }),
});

// ─── Members (inline, scoped to project) ───

export const projectMembersApi = {
  getAll: (projectId: number): Promise<ApiResult<ProjectMember[]>> =>
    projectControllerFindAllMembers(projectId).then((r) => ({ data: r.data })),

  add: (projectId: number, data: CreateProjectMemberRequest): Promise<ApiResult<ProjectMember>> =>
    projectControllerCreateMember(projectId, data).then((m) => ({ data: m })),

  update: (
    projectId: number,
    memberId: number,
    data: UpdateProjectMemberRequest,
  ): Promise<ApiResult<ProjectMember>> =>
    projectControllerUpdateMember(projectId, memberId, data).then((m) => ({ data: m })),

  remove: (projectId: number, memberId: number) =>
    projectControllerDeleteMember(projectId, memberId),
};

// ─── Milestones (drill-down, scoped to project) ───

export const milestonesApi = {
  getAll: (projectId: number): Promise<ApiResult<Milestone[]>> =>
    projectControllerFindAllMilestones(projectId).then((r) => ({ data: r.data })),

  getById: (projectId: number, milestoneId: number): Promise<ApiResult<Milestone>> =>
    projectControllerFindMilestoneById(projectId, milestoneId).then((data) => ({ data })),

  create: (projectId: number, data: CreateMilestoneRequest): Promise<ApiResult<Milestone>> =>
    projectControllerCreateMilestone(projectId, data).then((m) => ({ data: m })),

  update: (
    projectId: number,
    milestoneId: number,
    data: UpdateMilestoneRequest,
  ): Promise<ApiResult<Milestone>> =>
    projectControllerUpdateMilestone(projectId, milestoneId, data).then((m) => ({ data: m })),

  delete: (projectId: number, milestoneId: number) =>
    projectControllerDeleteMilestone(projectId, milestoneId),

  search: (projectId: number, query: string): Promise<ApiResult<Milestone[]>> =>
    projectControllerSearchMilestones(projectId, { query }).then((r) => ({ data: r.data })),
};

// ─── Experiments (drill-down, scoped to project) ───

export const experimentsApi = {
  getAll: (projectId: number): Promise<ApiResult<Experiment[]>> =>
    projectControllerFindAllExperiments(projectId).then((r) => ({ data: r.data })),

  getById: (projectId: number, experimentId: number): Promise<ApiResult<Experiment>> =>
    projectControllerFindExperimentById(projectId, experimentId).then((data) => ({ data })),

  create: (projectId: number, data: CreateExperimentRequest): Promise<ApiResult<Experiment>> =>
    projectControllerCreateExperiment(projectId, data).then((e) => ({ data: e })),

  update: (
    projectId: number,
    experimentId: number,
    data: UpdateExperimentRequest,
  ): Promise<ApiResult<Experiment>> =>
    projectControllerUpdateExperiment(projectId, experimentId, data).then((e) => ({ data: e })),

  delete: (projectId: number, experimentId: number) =>
    projectControllerDeleteExperiment(projectId, experimentId),

  search: (projectId: number, query: string): Promise<ApiResult<Experiment[]>> =>
    projectControllerSearchExperiments(projectId, { query }).then((r) => ({ data: r.data })),
};
