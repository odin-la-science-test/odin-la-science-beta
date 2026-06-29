import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { PdfDetail, PdfMergeButton, PdfUpload } from './components';
import { computePdfStats, getPdfColumns } from './config';
import { useMyPdfDocuments, useUpdatePdfDocument } from './hooks';
import type { PdfDocument, UpdatePdfDocumentRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PDF TOOLKIT PAGE — Hugin Lab in-app PDF toolkit (AgDR-LOCAL-0047)
// createCollectionPage: upload as editor, detail panel for download/split,
// context-bar merge button. No search endpoint (search disabled).
// ═══════════════════════════════════════════════════════════════════════════

export const PdfToolkitPage = createCollectionPage<PdfDocument>({
  moduleKey: 'pdf-toolkit',
  iconName: 'file-text',
  backTo: '/lab',
  search: false,
  translations: (t) => ({
    title: t('pdfToolkit.title'),
    searchPlaceholder: t('pdfToolkit.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('pdfToolkit.emptyTitle'),
    emptyDatabase: t('pdfToolkit.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyPdfDocuments,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  columns: getPdfColumns,
  computeStats: computePdfStats,
  contextBarTrailingSlot: <PdfMergeButton />,
  renderDetail: ({ item, onClose, onEdit }) => (
    <PdfDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <PdfUpload onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'pdfToolkit.newDocument', createTitle: 'pdfToolkit.uploadTitle' },
  hasEdit: false,
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/pdf/${item.id}`,
    },
  },
  collection: {
    views: ['table'],
    editable: { fields: defineEditable<UpdatePdfDocumentRequest>({ name: true }) },
  },
  useFieldPatch: () => buildFieldPatch(useUpdatePdfDocument()),
});
