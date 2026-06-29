import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import { organizationApi } from './api';
import type {
  AddMemberRequest,
  CreateOrganizationRequest,
  CreateSupervisionRequest,
  UpdateMemberRoleRequest,
  UpdateOrganizationRequest,
  UpdateSeatsRequest,
} from './types';

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.organization',
  accentColor: HUGIN_PRIMARY,
};

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION HOOKS - TanStack Query hooks
// ═══════════════════════════════════════════════════════════════════════════

export const organizationKeys = {
  all: ['organizations'] as const,
  myOrganizations: () => [...organizationKeys.all, 'my'] as const,
  detail: (id: number) => [...organizationKeys.all, 'detail', id] as const,
  search: (query: string) => [...organizationKeys.all, 'search', query] as const,
  members: (orgId: number) => [...organizationKeys.all, 'members', orgId] as const,
  supervisions: (orgId: number) => [...organizationKeys.all, 'supervisions', orgId] as const,
  mySupervisees: (orgId: number) => [...organizationKeys.all, 'my-supervisees', orgId] as const,
  mySupervisors: (orgId: number) => [...organizationKeys.all, 'my-supervisors', orgId] as const,
};

// ─── Organizations (user) ───

export const useMyOrganizations = () => {
  return useQuery({
    queryKey: organizationKeys.myOrganizations(),
    queryFn: () => organizationApi.getMyOrganizations().then((res) => res.data),
  });
};

export const useOrganizationDetail = (id: number) => {
  return useQuery({
    queryKey: organizationKeys.detail(id),
    queryFn: () => organizationApi.getById(id).then((res) => res.data),
    enabled: !!id,
  });
};

export const useSearchOrganizations = (query: string) => {
  return useQuery({
    queryKey: organizationKeys.search(query),
    queryFn: () => organizationApi.search(query).then((res) => res.data),
    enabled: query.length >= 2,
  });
};

export const useCreateOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateOrganizationRequest) => {
      const result = await organizationApi.create(data).then((res) => res.data);
      logActivity(AL, 'create', 'plus');
      return result;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: organizationKeys.myOrganizations() }),
  });
};

export const useUpdateOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateOrganizationRequest }) => {
      const result = await organizationApi.update(id, data).then((res) => res.data);
      logActivity(AL, 'update', 'pencil');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

// ─── Organizations (admin) ───

export const useAllOrganizations = () => {
  return useQuery({
    queryKey: [...organizationKeys.all, 'admin-all'] as const,
    queryFn: () => organizationApi.getAllOrganizations().then((res) => res.data),
  });
};

export const useUpdateSeats = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateSeatsRequest }) => {
      const result = await organizationApi.updateSeats(id, data).then((res) => res.data);
      logActivity(AL, 'update', 'armchair');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

export const useDeleteOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await organizationApi.deleteOrg(id);
      logActivity(AL, 'delete', 'trash-2');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

// ─── Members ───

export const useOrganizationMembers = (orgId: number) => {
  return useQuery({
    queryKey: organizationKeys.members(orgId),
    queryFn: () => organizationApi.getMembers(orgId).then((res) => res.data),
    enabled: !!orgId,
  });
};

export const useAddMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orgId, data }: { orgId: number; data: AddMemberRequest }) => {
      const result = await organizationApi.addMember(orgId, data).then((res) => res.data);
      logActivity(AL, 'addMember', 'user-plus');
      return result;
    },
    onSuccess: (_, { orgId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationKeys.members(orgId) }),
        queryClient.invalidateQueries({ queryKey: organizationKeys.detail(orgId) }),
      ]),
  });
};

export const useUpdateMemberRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orgId,
      membershipId,
      data,
    }: {
      orgId: number;
      membershipId: number;
      data: UpdateMemberRoleRequest;
    }) => {
      const result = await organizationApi
        .updateMemberRole(orgId, membershipId, data)
        .then((res) => res.data);
      logActivity(AL, 'updateMemberRole', 'shield');
      return result;
    },
    onSuccess: (_, { orgId }) =>
      queryClient.invalidateQueries({ queryKey: organizationKeys.members(orgId) }),
  });
};

export const useRemoveMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orgId, membershipId }: { orgId: number; membershipId: number }) => {
      await organizationApi.removeMember(orgId, membershipId);
      logActivity(AL, 'removeMember', 'user-minus');
    },
    onSuccess: (_, { orgId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationKeys.members(orgId) }),
        queryClient.invalidateQueries({ queryKey: organizationKeys.detail(orgId) }),
      ]),
  });
};

export const useAcceptInvitation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orgId: number) => {
      const result = await organizationApi.acceptInvitation(orgId).then((res) => res.data);
      logActivity(AL, 'acceptInvitation', 'check');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

export const useLeaveOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orgId: number) => {
      await organizationApi.leaveOrganization(orgId);
      logActivity(AL, 'leave', 'log-out');
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: organizationKeys.myOrganizations() }),
  });
};

// ─── Supervisions ───

export const useSupervisions = (orgId: number) => {
  return useQuery({
    queryKey: organizationKeys.supervisions(orgId),
    queryFn: () => organizationApi.getSupervisions(orgId).then((res) => res.data),
    enabled: !!orgId,
  });
};

export const useCreateSupervision = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orgId, data }: { orgId: number; data: CreateSupervisionRequest }) => {
      const result = await organizationApi.createSupervision(orgId, data).then((res) => res.data);
      logActivity(AL, 'createSupervision', 'eye');
      return result;
    },
    onSuccess: (_, { orgId }) =>
      queryClient.invalidateQueries({ queryKey: organizationKeys.supervisions(orgId) }),
  });
};

export const useDeleteSupervision = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orgId, supervisionId }: { orgId: number; supervisionId: number }) => {
      await organizationApi.deleteSupervision(orgId, supervisionId);
      logActivity(AL, 'deleteSupervision', 'eye-off');
    },
    onSuccess: (_, { orgId }) =>
      queryClient.invalidateQueries({ queryKey: organizationKeys.supervisions(orgId) }),
  });
};

export const useMySupervisees = (orgId: number) => {
  return useQuery({
    queryKey: organizationKeys.mySupervisees(orgId),
    queryFn: () => organizationApi.getMySupervisees(orgId).then((res) => res.data),
    enabled: !!orgId,
  });
};

export const useMySupervisors = (orgId: number) => {
  return useQuery({
    queryKey: organizationKeys.mySupervisors(orgId),
    queryFn: () => organizationApi.getMySupervisors(orgId).then((res) => res.data),
    enabled: !!orgId,
  });
};
