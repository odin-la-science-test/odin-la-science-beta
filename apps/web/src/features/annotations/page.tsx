import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { AnnotationDetailPanel, AnnotationEditor } from './components';
import {
  getAnnotationCardConfig,
  getAnnotationColumns,
  getAnnotationExportColumns,
  getAnnotationFilters,
} from './config';
import { useMyAnnotations, useSearchAnnotations, useUpdateAnnotation } from './hooks';
import type { Annotation, UpdateAnnotationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATIONS PAGE - Hugin Lab annotations module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const AnnotationsPage = createCollectionPage<Annotation>({
  moduleKey: 'annotation',
  iconName: 'sticky-note',
  backTo: '/lab',
  translations: (t) => ({
    title: t('annotations.title'),
    searchPlaceholder: t('annotations.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('annotations.emptyTitle'),
    emptyDatabase: t('annotations.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyAnnotations,
  useSearch: useSearchAnnotations,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  filters: getAnnotationFilters,
  columns: getAnnotationColumns,
  exportConfig: { getColumns: getAnnotationExportColumns },
  cardConfig: getAnnotationCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateAnnotationRequest>({ content: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateAnnotation —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateAnnotation()),
  renderDetail: ({ item, onClose, onEdit }) => (
    <AnnotationDetailPanel annotation={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <AnnotationEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: {
    labelKey: 'annotations.newAnnotation',
    createTitle: 'annotations.createTitle',
    editTitle: 'annotations.editTitle',
  },
  hasEdit: false,
  showCompare: false,
  // AgDR-LOCAL-0021 §5 — favourite is OFF (favorite: false), not a resolver pair.
  // Annotations are a pure meta-overlay attached to ANOTHER entity
  // (identity is `${entityType} #${entityId}`, body is free-text `content`):
  //   • No human label — the only "name" is `content`, free text truncated to
  //     `…` everywhere; the AnnotationDto carries no name/title/subject/code.
  //   • No per-id detail route — the module registers only the flat collection
  //     route `lab/annotations` (search resultRoute is `/lab/annotations`);
  //     detail is an in-page renderDetail panel overlay, never a navigable
  //     `/lab/annotations/:id`. The only `annotations/${id}` paths are REST
  //     endpoints (`/api/v1/annotations/:id`), not client router routes.
  // A favourite would therefore have neither a meaningful label nor a working
  // deep-link, so it is disabled rather than fabricating either.
  entityActions: {
    favorite: false,
  },
});
