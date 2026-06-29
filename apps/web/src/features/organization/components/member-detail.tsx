import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Trash2, User } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { ORGANIZATION_ROLES } from '@/api/generated/enum-values';
import { UserAvatar } from '@/components/common/user-avatar';
import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { formatDate } from '@/lib/format';

import { getRoleLabel } from '../config';
import { useRemoveMember, useUpdateMemberRole } from '../hooks';
import type { MembershipStatus, OrganizationMembership } from '../types';
import { MemberSupervisions } from './member-supervisions';

// ═══════════════════════════════════════════════════════════════════════════
// MEMBER DETAIL PANEL - View and manage a single organization member
// ═══════════════════════════════════════════════════════════════════════════

interface MemberDetailPanelProps {
  member: OrganizationMembership;
  onClose: () => void;
}

function getStatusLabel(status: MembershipStatus, t: (key: string) => string): string {
  switch (status) {
    case 'ACTIVE':
      return t('organization.statuses.active');
    case 'INVITED':
      return t('organization.statuses.invited');
    case 'REMOVED':
      return t('organization.statuses.removed');
    default:
      return status;
  }
}

function getStatusVariant(status: MembershipStatus): 'success' | 'warning' | 'destructive' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'INVITED':
      return 'warning';
    case 'REMOVED':
      return 'destructive';
    default:
      return 'warning';
  }
}

export function MemberDetailPanel({ member, onClose }: Readonly<MemberDetailPanelProps>) {
  const { t } = useTranslation();
  const updateRole = useUpdateMemberRole();
  const removeMember = useRemoveMember();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const handleRoleChange = async (newRole: string) => {
    const role = ORGANIZATION_ROLES.find((r) => r === newRole);
    if (!role) return;
    try {
      await updateRole.mutateAsync({
        orgId: member.organizationId,
        membershipId: member.id,
        data: { role },
      });
      toast({ title: t('organization.memberRoleChanged') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.error'), variant: 'destructive' });
    }
  };

  const handleRemove = async () => {
    try {
      await removeMember.mutateAsync({
        orgId: member.organizationId,
        membershipId: member.id,
      });
      toast({ title: t('organization.memberRemoved') });
      onClose();
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.error'), variant: 'destructive' });
    }
  };

  const name = member.userFullName || member.userEmail;

  return (
    <DetailPanelContent
      title={name}
      badge={
        <Badge variant={getStatusVariant(member.status)}>{getStatusLabel(member.status, t)}</Badge>
      }
    >
      <div className="space-y-6">
        {/* Avatar profil */}
        <div className="flex justify-center pt-2">
          <UserAvatar userId={member.userId} avatarId={member.userAvatarId} name={name} size="lg" />
        </div>

        <DetailSection title={t('organization.members')} icon={User}>
          <DetailRow label={t('organization.email')} value={member.userEmail} copyable />
          {member.userFullName && (
            <DetailRow label={t('contacts.name')} value={member.userFullName} />
          )}
          <DetailRow label={t('organization.role')} value={getRoleLabel(member.role, t)} />
          <DetailRow label={t('organization.status')} value={getStatusLabel(member.status, t)} />
        </DetailSection>

        <DetailSection title={t('organization.joinedAt')} icon={Clock}>
          <DetailRow label={t('organization.joinedAt')} value={formatDate(member.joinedAt)} />
        </DetailSection>

        {/* Supervisions */}
        <MemberSupervisions member={member} />

        {/* Actions */}
        <DetailSection title={t('organization.changeRole')} icon={User}>
          <Select
            value={member.role}
            onValueChange={(v) => {
              if (v) void handleRoleChange(v);
            }}
            disabled={updateRole.isPending}
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORGANIZATION_ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {getRoleLabel(role, t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </DetailSection>

        <div className="pt-2">
          {!confirmRemove ? (
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 text-destructive hover:text-destructive"
              onClick={() => setConfirmRemove(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('organization.removeMember')}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                className="flex-1"
                onClick={() => void handleRemove()}
                disabled={removeMember.isPending}
              >
                {t('common.confirm')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setConfirmRemove(false)}
              >
                {t('common.cancel')}
              </Button>
            </div>
          )}
        </div>
      </div>
    </DetailPanelContent>
  );
}
