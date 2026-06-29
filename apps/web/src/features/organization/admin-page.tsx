import { createCollectionPage } from '@/lib/create-collection-page';

import { OrganizationDetailPanel } from './components/organization-detail';
import { OrganizationEditor } from './components/organization-editor';
import { getOrganizationCardConfig, getOrganizationColumns } from './config';
import { useAllOrganizations, useSearchOrganizations } from './hooks';
import type { Organization } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ADMIN ORGANIZATION PAGE - Dashboard for admins to manage organizations
// Click org → detail sidebar with info + "Manage members" button → drill-down
// ═══════════════════════════════════════════════════════════════════════════

export const AdminOrganizationPage = createCollectionPage<Organization>({
  moduleKey: 'admin-organization',
  iconName: 'building-2',
  backTo: '/lab',
  translations: (t) => ({
    title: t('adminOrganization.title'),
    searchPlaceholder: t('adminOrganization.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('adminOrganization.emptyTitle'),
    emptyDatabase: t('adminOrganization.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useAllOrganizations,
  useSearch: useSearchOrganizations,
  defaultSort: { key: 'name', direction: 'asc' },
  columns: getOrganizationColumns,
  cardConfig: getOrganizationCardConfig,
  renderDetail: ({ item }) => <OrganizationDetailPanel organization={item} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <OrganizationEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: {
    labelKey: 'adminOrganization.newOrganization',
    createTitle: 'adminOrganization.createTitle',
  },
  collection: { views: ['table', 'cards'] }, // AgDR-LOCAL-0021
  // AgDR-LOCAL-0021 §5 — favourite carries the organization's human name, never a
  // raw numeric id; mirrors the detail panel's title (organization.name). Route
  // base is /lab/organization (definition.ts resultRoute + members drill-down).
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/organization/${item.id}`,
    },
  },
});
