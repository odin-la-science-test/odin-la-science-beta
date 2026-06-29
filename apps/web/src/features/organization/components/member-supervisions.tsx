import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GitBranch, Plus, X } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { UserAvatar } from '@/components/common/user-avatar';
import { DetailSection } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';

import {
  useCreateSupervision,
  useDeleteSupervision,
  useOrganizationMembers,
  useSupervisions,
} from '../hooks';
import type { OrganizationMembership, SupervisionRelationship } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MEMBER SUPERVISIONS - Supervision sections in the member detail panel
// ═══════════════════════════════════════════════════════════════════════════

interface MemberSupervisionsProps {
  member: OrganizationMembership;
}

function SupervisionList({
  items,
  nameKey,
  userIdKey,
  avatarIdKey,
  onDelete,
  isDeleting,
}: Readonly<{
  items: SupervisionRelationship[];
  nameKey: 'superviseeName' | 'supervisorName';
  userIdKey: 'superviseeId' | 'supervisorId';
  avatarIdKey: 'superviseeAvatarId' | 'supervisorAvatarId';
  onDelete: (id: number) => void;
  isDeleting: boolean;
}>) {
  const { t } = useTranslation();

  if (items.length === 0) return null;

  return (
    <div className="space-y-1">
      {items.map((s) => (
        <div key={s.id} className="group flex items-center justify-between py-1 text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar
              userId={s[userIdKey]}
              avatarId={s[avatarIdKey]}
              name={s[nameKey]}
              size="xs"
            />
            <span className="truncate">{s[nameKey]}</span>
          </div>
          <button
            type="button"
            onClick={() => onDelete(s.id)}
            disabled={isDeleting}
            aria-label={t('common.delete')}
            className="rounded p-0.5 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AddSupervisionSelect({
  orgId,
  memberId,
  direction,
  existingIds,
  members,
}: Readonly<{
  orgId: number;
  memberId: number;
  direction: 'supervisee' | 'supervisor';
  existingIds: Set<number>;
  members: OrganizationMembership[];
}>) {
  const { t } = useTranslation();
  const createSupervision = useCreateSupervision();
  const [adding, setAdding] = useState(false);

  const availableMembers = members.filter(
    (m) => m.userId !== memberId && !existingIds.has(m.userId) && m.status === 'ACTIVE',
  );

  const handleAdd = async (targetUserId: string) => {
    const data =
      direction === 'supervisee'
        ? { supervisorId: memberId, superviseeId: Number(targetUserId) }
        : { supervisorId: Number(targetUserId), superviseeId: memberId };

    try {
      await createSupervision.mutateAsync({ orgId, data });
      toast({ title: t('organization.supervisionAdded') });
      setAdding(false);
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.error'), variant: 'destructive' });
    }
  };

  if (!adding) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="mt-1 w-full gap-1.5"
        onClick={() => setAdding(true)}
      >
        <Plus className="h-3 w-3" />
        {direction === 'supervisee'
          ? t('organization.addSupervisee')
          : t('organization.addSupervisor')}
      </Button>
    );
  }

  return (
    <div className="mt-1 flex gap-1.5">
      <Select
        onValueChange={(v) => {
          if (typeof v === 'string') void handleAdd(v);
        }}
        disabled={createSupervision.isPending}
      >
        <SelectTrigger className="h-7 flex-1 text-xs">
          <SelectValue placeholder={t('organization.memberEmail')} />
        </SelectTrigger>
        <SelectContent>
          {availableMembers.map((m) => (
            <SelectItem key={m.userId} value={String(m.userId)}>
              {m.userFullName || m.userEmail}
            </SelectItem>
          ))}
          {availableMembers.length === 0 && (
            <div className="px-2 py-1.5 text-xs text-muted-foreground">
              {t('organization.noMembers')}
            </div>
          )}
        </SelectContent>
      </Select>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2"
        onClick={() => setAdding(false)}
        aria-label={t('common.cancel')}
      >
        <X className="h-3 w-3" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function MemberSupervisions({ member }: Readonly<MemberSupervisionsProps>) {
  const { t } = useTranslation();
  const { data: supervisions = [] } = useSupervisions(member.organizationId);
  const { data: members = [] } = useOrganizationMembers(member.organizationId);
  const deleteSupervision = useDeleteSupervision();

  const supervisees = supervisions.filter((s) => s.supervisorId === member.userId);
  const supervisors = supervisions.filter((s) => s.superviseeId === member.userId);

  const superviseeIds = new Set(supervisees.map((s) => s.superviseeId));
  const supervisorIds = new Set(supervisors.map((s) => s.supervisorId));

  const handleDelete = async (supervisionId: number) => {
    try {
      await deleteSupervision.mutateAsync({ orgId: member.organizationId, supervisionId });
      toast({ title: t('organization.supervisionRemoved') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.error'), variant: 'destructive' });
    }
  };

  return (
    <>
      <DetailSection
        title={`${t('organization.supervises')} (${supervisees.length})`}
        icon={GitBranch}
      >
        <SupervisionList
          items={supervisees}
          nameKey="superviseeName"
          userIdKey="superviseeId"
          avatarIdKey="superviseeAvatarId"
          onDelete={(id) => void handleDelete(id)}
          isDeleting={deleteSupervision.isPending}
        />
        <AddSupervisionSelect
          orgId={member.organizationId}
          memberId={member.userId}
          direction="supervisee"
          existingIds={superviseeIds}
          members={members}
        />
      </DetailSection>

      <DetailSection
        title={`${t('organization.supervisedBy')} (${supervisors.length})`}
        icon={GitBranch}
      >
        <SupervisionList
          items={supervisors}
          nameKey="supervisorName"
          userIdKey="supervisorId"
          avatarIdKey="supervisorAvatarId"
          onDelete={(id) => void handleDelete(id)}
          isDeleting={deleteSupervision.isPending}
        />
        <AddSupervisionSelect
          orgId={member.organizationId}
          memberId={member.userId}
          direction="supervisor"
          existingIds={supervisorIds}
          members={members}
        />
      </DetailSection>
    </>
  );
}
