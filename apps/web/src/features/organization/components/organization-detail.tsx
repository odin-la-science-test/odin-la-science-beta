import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Building2, GitBranch, Ticket, Users } from 'lucide-react';

import { UserAvatar } from '@/components/common/user-avatar';
import { DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { SaveIndicator } from '@/components/modules/shared/inline-fields/save-indicator';
import { Button, Input } from '@/components/ui';
import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { formatDate } from '@/lib/format';
import { useAuthStore } from '@/stores';

import { useOrganizationMembers, useSupervisions, useUpdateSeats } from '../hooks';
import type { Organization, OrganizationType } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION DETAIL PANEL - View details + navigate to members
// ═══════════════════════════════════════════════════════════════════════════

function getOrgTypeLabel(
  type: OrganizationType | null | undefined,
  t: (key: string) => string,
): string {
  switch (type) {
    case 'UNIVERSITE':
      return t('organization.types.university');
    case 'ENTREPRISE':
      return t('organization.types.company');
    case 'HOPITAL':
      return t('organization.types.hospital');
    case 'INSTITUT':
      return t('organization.types.institute');
    case 'ASSOCIATION':
      return t('organization.types.association');
    case 'AUTRE':
      return t('organization.types.other');
    default:
      return type ?? '';
  }
}

function getRoleLabel(role: string, t: (key: string) => string): string {
  switch (role) {
    case 'OWNER':
      return t('organization.roles.owner');
    case 'ADMIN':
      return t('organization.roles.admin');
    case 'MEMBER':
      return t('organization.roles.member');
    default:
      return role;
  }
}

export function OrganizationDetailPanel({
  organization,
}: Readonly<{ organization: Organization }>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'SITE_ADMIN';
  const { data: members } = useOrganizationMembers(organization.id);
  const { data: supervisions } = useSupervisions(organization.id);
  const updateSeats = useUpdateSeats();
  const [seatsInput, setSeatsInput] = useState<string>(
    organization.seatsTotal === null ? '' : String(organization.seatsTotal),
  );
  const [seatsStatus, setSeatsStatus] = useState<SaveStatus>('idle');

  // Apply-direct (AgDR-0202): seats save on blur, no Save/Cancel. '' = unlimited.
  const handleSeatsBlur = () => {
    const trimmed = seatsInput.trim();
    const parsed = trimmed === '' ? null : Number.parseInt(trimmed, 10);
    if (trimmed !== '' && (Number.isNaN(parsed!) || parsed! < 0)) {
      // Invalid — revert to the last persisted value.
      setSeatsInput(organization.seatsTotal === null ? '' : String(organization.seatsTotal));
      return;
    }
    if (parsed === (organization.seatsTotal ?? null)) return;
    setSeatsStatus('saving');
    updateSeats.mutate(
      { id: organization.id, data: { seatsTotal: parsed } },
      {
        onSuccess: () => {
          setSeatsStatus('saved');
          setTimeout(() => setSeatsStatus('idle'), 1500);
        },
        onError: () => {
          setSeatsStatus('error');
          setSeatsInput(organization.seatsTotal === null ? '' : String(organization.seatsTotal));
          setTimeout(() => setSeatsStatus('idle'), 1500);
        },
      },
    );
  };

  return (
    <DetailPanelContent title={organization.name} icon={Building2}>
      {/* Seats (admin only) */}
      {isAdmin && (
        <DetailSection title={t('adminOrganization.seatsSection')} icon={Ticket}>
          <div className="space-y-2">
            <DetailRow
              label={t('adminOrganization.seatsUsed')}
              value={`${organization.seatsUsed} / ${organization.seatsTotal ?? '∞'}`}
            />
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                className="h-7 w-24 text-sm"
                placeholder={t('adminOrganization.seatsUnlimited')}
                value={seatsInput}
                onChange={(e) => setSeatsInput(e.target.value)}
                onBlur={handleSeatsBlur}
                aria-label={t('adminOrganization.editSeats')}
              />
              <SaveIndicator status={seatsStatus} />
            </div>
          </div>
        </DetailSection>
      )}

      {/* Information */}
      <DetailSection title={t('organization.info')} icon={Building2}>
        <DetailRow label={t('organization.type')} value={getOrgTypeLabel(organization.type, t)} />
        {organization.description && (
          <DetailRow label={t('organization.description')} value={organization.description} />
        )}
        {organization.website && (
          <DetailRow label={t('organization.website')} value={organization.website} />
        )}
        <DetailRow label={t('organization.createdBy')} value={organization.createdByName} />
        <DetailRow label={t('organization.createdAt')} value={formatDate(organization.createdAt)} />
      </DetailSection>

      {/* Members (preview + drill-down button) */}
      <DetailSection title={`${t('organization.members')} (${members?.length ?? 0})`} icon={Users}>
        {members && members.length > 0 ? (
          <div className="space-y-1.5">
            {members.slice(0, 5).map((m) => (
              <div key={m.id} className="flex items-center justify-between py-1 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <UserAvatar
                    userId={m.userId}
                    avatarId={m.userAvatarId}
                    name={m.userFullName || m.userEmail}
                    size="xs"
                  />
                  <span className="truncate">{m.userFullName || m.userEmail}</span>
                </div>
                <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                  {getRoleLabel(m.role, t)}
                </span>
              </div>
            ))}
            {members.length > 5 && (
              <p className="text-xs text-muted-foreground">
                +{members.length - 5} {t('organization.members').toLowerCase()}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('organization.noMembers')}</p>
        )}
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full gap-2"
          onClick={() => void navigate(`/lab/organization/${organization.id}`)}
        >
          <Users className="h-3.5 w-3.5" />
          {t('organization.manageMembers')}
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>
      </DetailSection>

      {/* Supervisions */}
      <DetailSection
        title={`${t('organization.supervisions')} (${supervisions?.length ?? 0})`}
        icon={GitBranch}
      >
        {supervisions && supervisions.length > 0 ? (
          <div className="space-y-1.5">
            {supervisions.map((s) => (
              <div key={s.id} className="flex items-center gap-1.5 py-1 text-sm">
                <UserAvatar
                  userId={s.supervisorId}
                  avatarId={s.supervisorAvatarId}
                  name={s.supervisorName}
                  size="xs"
                />
                <span className="font-medium">{s.supervisorName}</span>
                <span className="mx-1 text-muted-foreground">→</span>
                <UserAvatar
                  userId={s.superviseeId}
                  avatarId={s.superviseeAvatarId}
                  name={s.superviseeName}
                  size="xs"
                />
                <span>{s.superviseeName}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('organization.noSupervisions')}</p>
        )}
      </DetailSection>
    </DetailPanelContent>
  );
}
