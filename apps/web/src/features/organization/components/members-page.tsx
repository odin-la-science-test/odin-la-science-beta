import { createDrilldownPage } from '@/lib/create-drilldown-page';

import { getMemberCardConfig, getMemberColumns } from '../config';
import { useOrganizationDetail, useOrganizationMembers } from '../hooks';
import type { Organization, OrganizationMembership } from '../types';
import { MemberDetailPanel } from './member-detail';
import { MemberEditor } from './member-editor';

// ═══════════════════════════════════════════════════════════════════════════
// MEMBERS PAGE - Drill-down page listing members of a specific organization
// ═══════════════════════════════════════════════════════════════════════════

export const MembersPage = createDrilldownPage<Organization, OrganizationMembership>({
  moduleKey: 'organization-members',
  icon: 'users',
  parentRoute: '/lab/organization',

  useParentDetail: useOrganizationDetail,
  getParentName: (org) => org.name,

  useData: useOrganizationMembers,
  columns: getMemberColumns,
  cardConfig: getMemberCardConfig,
  defaultSort: { key: 'userFullName', direction: 'asc' },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards', 'kanban', 'calendar'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'joinedAt' },
  },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (member full name, with
  // the email as fallback when the display name is empty — same derivation as
  // MemberDetailPanel) and a deep-link route. A membership has no per-item detail
  // route; its deep link is the parent organisation's members collection page,
  // keyed by `organizationId` (the route :id), so a restored favourite lands on
  // the right organisation's member list.
  entityActions: {
    favorite: {
      getLabel: (item) => item.userFullName || item.userEmail,
      getRoute: (item) => `/lab/organization/${item.organizationId}`,
    },
  },

  renderDetail: ({ item, onClose }) => <MemberDetailPanel member={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, parentId }) => (
    <MemberEditor orgId={parentId} onSaved={onSaved} onCancel={onCancel} />
  ),
  newItemConfig: {
    labelKey: 'organization.addMember',
    createTitle: 'organization.addMemberTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('organization.members')}` : t('organization.members'),
    searchPlaceholder: t('organization.membersSearchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('organization.emptyTitle'),
    emptyDatabase: t('organization.noMembers'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
