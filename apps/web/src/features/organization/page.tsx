import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { OrganizationDetailPanel } from './components/organization-detail';
import { getOrganizationCardConfig, getOrganizationColumns } from './config';
import { useMyOrganizations, useSearchOrganizations, useUpdateOrganization } from './hooks';
import type { Organization, UpdateOrganizationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION PAGE - Hugin Lab organization module (user view)
// Auto-navigates to members if user has only one organization
// ═══════════════════════════════════════════════════════════════════════════

const OrganizationCollection = createCollectionPage<Organization>({
  moduleKey: 'organization',
  iconName: 'building-2',
  backTo: '/lab',
  translations: (t) => ({
    title: t('organization.title'),
    searchPlaceholder: t('organization.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('organization.emptyTitle'),
    emptyDatabase: t('organization.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyOrganizations,
  useSearch: useSearchOrganizations,
  defaultSort: { key: 'name', direction: 'asc' },
  columns: getOrganizationColumns,
  cardConfig: getOrganizationCardConfig,
  renderDetail: ({ item }) => <OrganizationDetailPanel organization={item} />,
  collection: {
    views: ['table', 'cards'], // AgDR-LOCAL-0021
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateOrganizationRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateOrganization).
  useFieldPatch: () => buildFieldPatch(useUpdateOrganization()),
  // AgDR-LOCAL-0021 §5: favourites store a human label (org name, not the raw id)
  // plus a deep-link to the per-id members page. annotations + signets keep the
  // moduleKey default (not added here).
  entityActions: {
    favorite: {
      getLabel: (item: Organization) => item.name,
      getRoute: (item: Organization) => `/lab/organization/${item.id}`,
    },
  },
});

export function OrganizationPage() {
  const navigate = useNavigate();
  const { data } = useMyOrganizations();

  useEffect(() => {
    if (data?.length === 1) {
      void navigate(`/lab/organization/${data[0]!.id}`, { replace: true });
    }
  }, [data, navigate]);

  return <OrganizationCollection />;
}
