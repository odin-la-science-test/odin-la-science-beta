import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { BudgetDetailPanel, BudgetEditor } from './components';
import { computeBudgetStats, getBudgetCardConfig, getBudgetColumns } from './config';
import { useBatchDeleteBudgets, useMyBudgets, useSearchBudgets, useUpdateBudget } from './hooks';
import type { Budget, UpdateBudgetRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET PAGE - Hugin Lab budget module
// Click on a budget opens detail panel with "View expenses" button
// which navigates to /lab/budget/:id (drill-down to expenses)
// ═══════════════════════════════════════════════════════════════════════════

export const BudgetPage = createCollectionPage<Budget>({
  moduleKey: 'budget',
  iconName: 'wallet',
  backTo: '/lab',
  translations: (t) => ({
    title: t('budget.title'),
    searchPlaceholder: t('budget.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('budget.emptyTitle'),
    emptyDatabase: t('budget.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyBudgets,
  useSearch: useSearchBudgets,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  columns: getBudgetColumns,
  cardConfig: getBudgetCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateBudgetRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateBudget —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateBudget()),
  computeStats: computeBudgetStats,
  renderDetail: ({ item, onClose }) => <BudgetDetailPanel budget={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <BudgetEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'budget.newBudget', createTitle: 'budget.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteBudgets),
  // AgDR-LOCAL-0021 §5 — favourite carries the budget name + its drill-down route,
  // never a raw numeric id. Detail route is /lab/budget/:budgetId (definition.ts).
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/budget/${item.id}`,
    },
  },
});
