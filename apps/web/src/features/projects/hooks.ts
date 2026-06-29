import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { experimentsApi, milestonesApi, projectMembersApi, projectsApi } from './api';
import type {
  CreateExperimentRequest,
  CreateMilestoneRequest,
  CreateProjectMemberRequest,
  CreateProjectRequest,
  Project,
  UpdateExperimentRequest,
  UpdateMilestoneRequest,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS HOOKS - CRUD factory + manual hooks for children
// ═══════════════════════════════════════════════════════════════════════════

// ─── Projects (via factory) ───

const crud = createCrudHooks<Project, CreateProjectRequest, UpdateProjectRequest>(
  projectsApi,
  'projects',
  {
    optimistic: true,
    events: {
      created: 'projects:created',
      updated: 'projects:updated',
      deleted: 'projects:deleted',
    },
    deleteErrorKey: 'projects.deleteError',
    moduleId: 'projects',
  },
);

export const projectKeys = crud.keys;
export const useMyProjects = crud.useList;
export const useProjectDetail = crud.useDetail;
export const useSearchProjects = crud.useSearch;
export const useCreateProject = crud.useCreate;
export const useUpdateProject = crud.useUpdate;
export const useDeleteProject = crud.useDelete;
export const useBatchDeleteProjects = crud.useBatchDelete;
export const useRestoreProject = crud.useRestore;

// ─── User search ───
// Re-export the canonical hook so member pickers share one cache identity
// (['users','search',query]) with the rest of the app instead of a divergent
// ['users-search',query] copy that double-fetches and cannot be co-invalidated.
export { useSearchUsers } from '@/hooks/use-search-users';

// ─── Members (inline) ───

const memberKeys = {
  all: (projectId: number) => ['project-members', projectId] as const,
};

export function useProjectMembers(projectId: number | null) {
  return useQuery({
    queryKey: memberKeys.all(projectId!),
    queryFn: () => projectMembersApi.getAll(projectId!).then((r) => r.data),
    enabled: projectId != null,
  });
}

export function useAddProjectMember(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProjectMemberRequest) =>
      projectMembersApi.add(projectId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.all(projectId) }),
  });
}

export function useUpdateProjectMember(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, data }: { memberId: number; data: UpdateProjectMemberRequest }) =>
      projectMembersApi.update(projectId, memberId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.all(projectId) }),
  });
}

export function useRemoveProjectMember(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId: number) => projectMembersApi.remove(projectId, memberId),
    onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.all(projectId) }),
  });
}

// ─── Milestones (drill-down) ───

export const milestoneKeys = {
  all: (projectId: number) => ['project-milestones', projectId] as const,
  search: (projectId: number, query: string) =>
    ['project-milestones', projectId, 'search', query] as const,
};

export const useProjectMilestones = (projectId: number) =>
  useQuery({
    queryKey: milestoneKeys.all(projectId),
    queryFn: () => milestonesApi.getAll(projectId).then((r) => r.data),
    enabled: !!projectId,
  });

export function useCreateMilestone(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMilestoneRequest) =>
      milestonesApi.create(projectId, data).then((r) => r.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: milestoneKeys.all(projectId) }),
        qc.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });
}

export function useUpdateMilestone(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ milestoneId, data }: { milestoneId: number; data: UpdateMilestoneRequest }) =>
      milestonesApi.update(projectId, milestoneId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: milestoneKeys.all(projectId) }),
  });
}

export function useDeleteMilestone(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (milestoneId: number) => milestonesApi.delete(projectId, milestoneId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: milestoneKeys.all(projectId) }),
        qc.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });
}

// ─── Experiments (drill-down) ───

export const experimentKeys = {
  all: (projectId: number) => ['project-experiments', projectId] as const,
  search: (projectId: number, query: string) =>
    ['project-experiments', projectId, 'search', query] as const,
};

export const useProjectExperiments = (projectId: number) =>
  useQuery({
    queryKey: experimentKeys.all(projectId),
    queryFn: () => experimentsApi.getAll(projectId).then((r) => r.data),
    enabled: !!projectId,
  });

export function useCreateExperiment(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExperimentRequest) =>
      experimentsApi.create(projectId, data).then((r) => r.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: experimentKeys.all(projectId) }),
        qc.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });
}

export function useUpdateExperiment(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ experimentId, data }: { experimentId: number; data: UpdateExperimentRequest }) =>
      experimentsApi.update(projectId, experimentId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: experimentKeys.all(projectId) }),
  });
}

export function useDeleteExperiment(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (experimentId: number) => experimentsApi.delete(projectId, experimentId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: experimentKeys.all(projectId) }),
        qc.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });
}
