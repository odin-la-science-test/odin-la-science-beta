import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserPlus, X } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateProject, useSearchUsers } from '../hooks';
import { type ProjectFormData, projectFormSchema } from '../schema';
import type { InitialMemberRequest, MemberRole, Project } from '../types';
import { getMemberRoleKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECT EDITOR - Create a project with optional initial members
// ═══════════════════════════════════════════════════════════════════════════

interface Props {
  onSaved: (project: Project) => void;
  onCancel: () => void;
  moduleKey: string;
}

const ROLES: MemberRole[] = ['OWNER', 'LEAD', 'CONTRIBUTOR', 'OBSERVER'];

export function ProjectEditor({ onSaved, onCancel, moduleKey }: Readonly<Props>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ProjectFormData>({
    moduleKey,
    schema: projectFormSchema,
    defaults: { name: '', description: '', status: 'DRAFT', startDate: '', endDate: '' },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const [memberSearch, setMemberSearch] = useState('');
  const [initialMembers, setInitialMembers] = useState<
    (InitialMemberRequest & { displayName: string })[]
  >([]);

  const { data: searchResults } = useSearchUsers(memberSearch);
  const createProject = useCreateProject();
  const isPending = createProject.isPending;

  const addMember = (userId: number, displayName: string) => {
    if (initialMembers.some((m) => m.userId === userId)) return;
    setInitialMembers((prev) => [...prev, { userId, role: 'CONTRIBUTOR', displayName }]);
    setMemberSearch('');
  };

  const removeMember = (userId: number) => {
    setInitialMembers((prev) => prev.filter((m) => m.userId !== userId));
  };

  const updateMemberRole = (userId: number, role: MemberRole) => {
    setInitialMembers((prev) => prev.map((m) => (m.userId === userId ? { ...m, role } : m)));
  };

  const onSubmit = async (data: ProjectFormData) => {
    try {
      const payload = {
        ...data,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
        initialMembers:
          initialMembers.length > 0
            ? initialMembers.map(({ userId, role }) => ({ userId, role }))
            : undefined,
      };
      const result = await createProject.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('projects.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('projects.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  const filteredResults = searchResults?.filter(
    (u) => !initialMembers.some((m) => m.userId === u.id),
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('projects.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('projects.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('projects.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.startDate')}>
          <Input type="date" {...register('startDate')} />
        </SidebarFormField>

        <SidebarFormField label={t('projects.endDate')}>
          <Input type="date" {...register('endDate')} />
        </SidebarFormField>

        {/* Initial members */}
        <SidebarFormField label={t('projects.team.addMembers')}>
          <div className="relative">
            <Input
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder={t('projects.team.searchUserPlaceholder')}
            />
            {filteredResults && filteredResults.length > 0 && (
              <div className="absolute z-10 mt-1 w-full rounded-md border border-border/40 bg-popover shadow-md">
                {filteredResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => addMember(u.id, `${u.firstName} ${u.lastName}`)}
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    {u.firstName} {u.lastName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {initialMembers.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {initialMembers.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center gap-2 rounded-md border border-border/40 bg-card px-2.5 py-1.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm">{m.displayName}</span>
                  <Select
                    value={m.role}
                    onValueChange={(v) => {
                      const role = ROLES.find((r) => r === v);
                      if (role) updateMemberRole(m.userId, role);
                    }}
                  >
                    <SelectTrigger variant="ghost" className="h-6 w-28 px-1 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r} className="text-xs">
                          {t(getMemberRoleKey(r))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    onClick={() => removeMember(m.userId)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('projects.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('projects.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
