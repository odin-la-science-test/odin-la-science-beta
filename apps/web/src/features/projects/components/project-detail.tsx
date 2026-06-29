import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  ArrowRight,
  Clock,
  FlaskConical,
  Milestone as MilestoneIcon,
  Shield,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

import { DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import {
  useAddProjectMember,
  useDeleteProject,
  useProjectDetail,
  useProjectExperiments,
  useProjectMembers,
  useRemoveProjectMember,
  useSearchUsers,
  useUpdateProject,
  useUpdateProjectMember,
} from '../hooks';
import type { MemberRole, Project, UpdateProjectRequest } from '../types';
import { getMemberRoleKey, getProjectStatusKey } from '../types';
import { ProjectDeleteButton } from './project-delete-button';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECT DETAIL PANEL — Inline editable, members inline, drill-down nav
// ═══════════════════════════════════════════════════════════════════════════

interface ProjectFormValues {
  name: string;
  description: string;
}

interface Props {
  project: Project;
  onClose: () => void;
}

const TEAM_ROLES: MemberRole[] = ['LEAD', 'CONTRIBUTOR', 'OBSERVER'];

export function ProjectDetailPanel({ project: initial, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const deleteMutation = useDeleteProject();
  const updateMutation = useUpdateProject();
  const addMember = useAddProjectMember(initial.id);
  const updateMember = useUpdateProjectMember(initial.id);
  const removeMember = useRemoveProjectMember(initial.id);

  const { data: freshProject } = useProjectDetail(initial.id);
  const project = freshProject ?? initial;
  const { data: members } = useProjectMembers(project.id);
  const { data: experiments } = useProjectExperiments(project.id);

  const [addSearch, setAddSearch] = useState('');
  const { data: searchResults } = useSearchUsers(addSearch);

  const entityValues: ProjectFormValues = {
    name: project.name,
    description: project.description ?? '',
  };
  const form = useForm<ProjectFormValues>({ defaultValues: entityValues });
  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ProjectFormValues,
    UpdateProjectRequest
  >({ form, updateMutation, entityId: project.id, entityValues });

  const owners = members?.filter((m) => m.role === 'OWNER') ?? [];
  const team = members?.filter((m) => m.role !== 'OWNER') ?? [];

  const getMemberExperiments = (userId: number) =>
    experiments?.filter((e) => e.assigneeId === userId) ?? [];

  const handleRoleChange = (memberId: number, role: MemberRole) => {
    updateMember.mutate(
      { memberId, data: { role } },
      { onError: () => toast({ title: t('projects.team.addError'), variant: 'destructive' }) },
    );
  };

  const handleRemove = (memberId: number) => {
    removeMember.mutate(memberId, {
      onSuccess: () => toast({ title: t('projects.team.memberRemoved') }),
      onError: () => toast({ title: t('projects.team.addError'), variant: 'destructive' }),
    });
  };

  const handleAddMember = (userId: number) => {
    setAddSearch('');
    addMember.mutate(
      { userId, role: 'CONTRIBUTOR' },
      {
        onSuccess: () => toast({ title: t('projects.team.memberAdded') }),
        onError: () => toast({ title: t('projects.team.addError'), variant: 'destructive' }),
      },
    );
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(project.id);
    toast({ title: t('projects.deleted') });
    onClose();
  };

  const filteredSearch = searchResults?.filter((u) => !members?.some((m) => m.userId === u.id));

  return (
    <DetailPanelContent
      title={project.name}
      subtitle={t(getProjectStatusKey(project.status))}
      actions={
        <ProjectDeleteButton
          onDelete={() => void handleDelete()}
          disabled={deleteMutation.isPending}
        />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('projects.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('projects.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('projects.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('projects.descriptionPlaceholder')}
          rows={4}
        />

        {/* Navigate to milestones */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/projects/${project.id}/milestones`)}
        >
          <MilestoneIcon className="h-3.5 w-3.5" />
          {t('projects.viewMilestones')} ({project.milestoneCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Navigate to experiments */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/projects/${project.id}/experiments`)}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          {t('projects.viewExperiments')} ({project.experimentCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Owners */}
        {owners.length > 0 && (
          <DetailSection title={t('projects.team.owners')} icon={Shield}>
            {owners.map((m) => (
              <DetailRow
                key={m.id}
                label={m.userName ?? m.userEmail ?? '—'}
                value={t(getMemberRoleKey(m.role))}
              />
            ))}
          </DetailSection>
        )}

        {/* Team */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <Users className="h-3.5 w-3.5" />
              {t('projects.team.title')}
            </div>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setAddSearch((v) => (v === '' ? ' ' : ''))}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t('projects.team.add')}
            </button>
          </div>

          {/* Add member search */}
          {addSearch !== '' && (
            <div className="relative mb-2">
              <Input
                value={addSearch.trim()}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder={t('projects.team.searchUserPlaceholder')}
                className="h-7 text-sm"
                autoFocus
              />
              {filteredSearch && filteredSearch.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-md border border-border/40 bg-popover shadow-md">
                  {filteredSearch.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
                      onClick={() => handleAddMember(u.id)}
                    >
                      {u.firstName} {u.lastName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {team.length === 0 && addSearch === '' && (
            <p className="py-1 text-xs text-muted-foreground">{t('projects.team.empty')}</p>
          )}

          <div className="space-y-1.5">
            {team.map((m) => {
              const contribs = getMemberExperiments(m.userId);
              return (
                <div key={m.id} className="rounded-md border border-border/30 px-2.5 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {m.userName ?? m.userEmail ?? '—'}
                    </span>
                    <Select
                      value={m.role}
                      onValueChange={(v) => {
                        const role = TEAM_ROLES.find((r) => r === v);
                        if (role) handleRoleChange(m.id, role);
                      }}
                    >
                      <SelectTrigger variant="ghost" className="h-6 w-28 px-1 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TEAM_ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="text-xs">
                            {t(getMemberRoleKey(r))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <button
                      type="button"
                      onClick={() => handleRemove(m.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {contribs.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 text-muted-foreground">
                      {contribs.map((e) => (
                        <span
                          key={e.id}
                          className="rounded bg-muted px-1.5 py-0.5 text-[10px] leading-tight"
                        >
                          {e.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Metadata */}
        <DetailSection title={t('projects.info')} icon={Clock}>
          {project.startDate && (
            <DetailRow
              label={t('projects.startDate')}
              value={new Date(project.startDate).toLocaleDateString()}
            />
          )}
          {project.endDate && (
            <DetailRow
              label={t('projects.endDate')}
              value={new Date(project.endDate).toLocaleDateString()}
            />
          )}
          <DetailRow label={t('projects.createdAt')} value={formatDateTime(project.createdAt)} />
          <DetailRow label={t('projects.updatedAt')} value={formatDateTime(project.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
