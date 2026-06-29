import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared/badge';
import { ModuleLink } from '@/components/modules/shared/module-link';
import type { ColumnDef } from '@/components/modules/types';
import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { registry } from '@/lib/module-registry/registry';

import { useSignetDetail, useSignetItems } from '../hooks';
import type { Signet, SignetItem } from '../types';
import { SignetItemDetailPanel } from './signet-item-detail';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET ITEMS PAGE — parent→child drill-down listing a signet's bookmarked
// references (#169, AgDR-0230 page-shape / AgDR-LOCAL-0034). Mirrors the
// organization→members drill-down: a parent-scoped, sortable/selectable
// collection at /lab/signets/:id, with breadcrumb, replacing the cramped
// read-only side-panel list. Items are morph refs (entityType + entityId),
// resolved to a human module label + a deep link via the registry.
// ═══════════════════════════════════════════════════════════════════════════

function getSignetItemColumns(_data: SignetItem[], t: TFunction): ColumnDef<SignetItem>[] {
  return [
    {
      key: 'entityType',
      header: t('signets.itemType'),
      sortable: true,
      render: (_value, row) => {
        const mod = registry.getByEntitySlug(row.entityType);
        return (
          <Badge variant="secondary" size="sm">
            {mod ? t(mod.translationKey) : row.entityType}
          </Badge>
        );
      },
    },
    {
      key: 'entityId',
      header: t('signets.itemRef'),
      render: (_value, row) => {
        const mod = registry.getByEntitySlug(row.entityType);
        return mod?.route?.path ? (
          <ModuleLink to={`/${mod.route.path}`} entityId={row.entityId} className="text-sm">
            #{row.entityId}
          </ModuleLink>
        ) : (
          <span className="text-sm text-muted-foreground">#{row.entityId}</span>
        );
      },
    },
    {
      key: 'addedAt',
      header: t('signets.addedAt'),
      sortable: true,
      width: '140px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.addedAt).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

export const SignetItemsPage = createDrilldownPage<Signet, SignetItem>({
  moduleKey: 'signet-items',
  icon: 'library-big',
  parentRoute: '/lab/signets',

  useParentDetail: useSignetDetail,
  getParentName: (signet) => signet.name,

  useData: useSignetItems,
  columns: getSignetItemColumns,
  defaultSort: { key: 'addedAt', direction: 'desc' },
  // Items are tabular morph refs (no rich card body); table is the only sensible
  // view, kept filterable/sortable/selectable by CollectionLayout.
  collection: { views: ['table'] },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('signets.items')}` : t('signets.items'),
    searchPlaceholder: t('signets.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('signets.noItems'),
    emptyDatabase: t('signets.noItems'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),

  renderDetail: ({ item, onClose }) => <SignetItemDetailPanel item={item} onClose={onClose} />,
});
