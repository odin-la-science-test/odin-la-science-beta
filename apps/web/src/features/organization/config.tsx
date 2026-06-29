import type { TFunction } from 'i18next';
import { Users } from 'lucide-react';

import { UserAvatar } from '@/components/common/user-avatar';
import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type {
  MembershipStatus,
  Organization,
  OrganizationMembership,
  OrganizationRole,
  OrganizationType,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

function getOrgTypeLabel(type: OrganizationType | null | undefined, t: TFunction): string {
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

export function getRoleLabel(role: OrganizationRole, t: TFunction): string {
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

function getStatusLabel(status: MembershipStatus, t: TFunction): string {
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

export function getMemberColumns(
  _data: OrganizationMembership[],
  t: TFunction,
): ColumnDef<OrganizationMembership>[] {
  return [
    {
      key: 'userFullName',
      header: t('organization.memberEmail'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            userId={row.userId}
            avatarId={row.userAvatarId}
            name={row.userFullName || row.userEmail}
            size="sm"
          />
          <span className="truncate font-medium">{row.userFullName || row.userEmail}</span>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('organization.role'),
      sortable: true,
      width: '140px',
      render: (_value, row) => <Badge variant="outline">{getRoleLabel(row.role, t)}</Badge>,
    },
    {
      key: 'status',
      header: t('organization.status'),
      sortable: true,
      width: '120px',
      render: (_value, row) => (
        <Badge variant={getStatusVariant(row.status)}>{getStatusLabel(row.status, t)}</Badge>
      ),
    },
    {
      key: 'joinedAt',
      header: t('organization.joinedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.joinedAt)}</span>
      ),
    },
  ];
}

// ─── Card Configurations ───

export function getOrganizationCardConfig(t: TFunction): CardConfig<Organization> {
  return {
    titleField: 'name',
    badges: [
      {
        key: 'type',
        render: (_value, row) => (
          <Badge variant="outline" size="sm">
            {getOrgTypeLabel(row.type, t)}
          </Badge>
        ),
      },
    ],
    descriptionField: 'description',
    infoFields: [
      {
        key: 'memberCount',
        label: t('organization.members'),
        render: (_value, row) => (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3 w-3" />
            <span>{row.memberCount}</span>
          </div>
        ),
      },
      {
        key: 'createdByName',
        label: t('organization.createdBy'),
      },
    ],
  };
}

export function getMemberCardConfig(t: TFunction): CardConfig<OrganizationMembership> {
  return {
    titleField: 'userFullName',
    subtitleField: 'userEmail',
    avatarRender: (row) => (
      <UserAvatar
        userId={row.userId}
        avatarId={row.userAvatarId}
        name={row.userFullName || row.userEmail}
        size="md"
      />
    ),
    badges: [
      {
        key: 'role',
        render: (_value, row) => (
          <Badge variant="outline" size="sm">
            {getRoleLabel(row.role, t)}
          </Badge>
        ),
      },
      {
        key: 'status',
        render: (_value, row) => (
          <Badge variant={getStatusVariant(row.status)} size="sm">
            {getStatusLabel(row.status, t)}
          </Badge>
        ),
      },
    ],
  };
}

// ─── Table Columns ───

export function getOrganizationColumns(
  _data: Organization[],
  t: TFunction,
): ColumnDef<Organization>[] {
  return [
    {
      key: 'name',
      header: t('organization.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'type',
      header: t('organization.type'),
      sortable: true,
      width: '160px',
      render: (_value, row) => <Badge variant="outline">{getOrgTypeLabel(row.type, t)}</Badge>,
    },
    {
      key: 'memberCount',
      header: t('organization.members'),
      sortable: true,
      width: '120px',
      render: (_value, row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          <span>{row.memberCount}</span>
        </div>
      ),
    },
    {
      key: 'seatsUsed',
      header: t('adminOrganization.seats'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const used = row.seatsUsed ?? 0;
        const total = row.seatsTotal;
        const isAtLimit = total !== null && used >= total;
        return (
          <div
            className={`flex items-center gap-1 text-sm ${isAtLimit ? 'text-destructive' : 'text-muted-foreground'}`}
          >
            <span>{used}</span>
            <span className="text-muted-foreground/50">/</span>
            <span>{total ?? '∞'}</span>
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      header: t('organization.createdAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];
}
