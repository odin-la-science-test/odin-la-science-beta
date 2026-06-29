import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { toast } from '@/hooks';
import { createCollectionPage } from '@/lib/create-collection-page';

import { ValidationDetail, ValidationEditor } from './components';
import { computeValidationStats, getValidationColumns, useValidationFilters } from './config';
import { useBatchDeleteValidations, useMyValidations, useSearchValidations } from './hooks';
import type { QualityValidation } from './types';

// ===============================================================================
// VALIDATION PAGE - Hugin Lab quality validation module
// Uses createCollectionPage for consistent UI with other modules
// ===============================================================================

/** Hook returning a batch-delete handler for validations */
function useValidationsBatchDelete() {
  const { t } = useTranslation();
  const mutation = useBatchDeleteValidations();

  return useCallback(
    (ids: Set<string | number>) => {
      const numericIds = [...ids].map(Number);
      mutation.mutate(numericIds, {
        onSuccess: () => {
          toast({ title: t('common.batchDeleteSuccess', { count: numericIds.length }) });
        },
        onError: () => {
          toast({ title: t('common.batchDeleteError'), variant: 'destructive' });
        },
      });
    },
    [mutation, t],
  );
}

export const ValidationPage = createCollectionPage<QualityValidation>({
  moduleKey: 'validation',
  iconName: 'check-circle',
  backTo: '/lab',
  translations: (t) => ({
    title: t('validation.title'),
    searchPlaceholder: t('validation.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('validation.emptyTitle'),
    emptyDatabase: t('validation.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyValidations,
  useSearch: useSearchValidations,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  useFilters: useValidationFilters,
  columns: getValidationColumns,
  computeStats: computeValidationStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <ValidationDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ValidationEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'validation.newValidation', createTitle: 'validation.createTitle' },
  hasEdit: false,
  useBatchDelete: useValidationsBatchDelete,
  // AgDR-LOCAL-0021 §5 — favourite carries the validation's human label
  // (`<sourceModule> #<entityId>`, e.g. "mycology #42"), never a raw numeric id;
  // mirrors the detail panel's title and the definition.ts search-result title.
  // Detail route base is /lab/validation (definition.ts resultRoute).
  entityActions: {
    favorite: {
      getLabel: (item) => `${item.sourceModule} #${item.entityId}`,
      getRoute: (item) => `/lab/validation/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'kanban'], kanban: { statusField: 'status' } },
});
