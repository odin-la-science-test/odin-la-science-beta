import { useTranslation } from 'react-i18next';

import { CollectionLayout } from '@/components/modules/layout/collection-layout';

import { getEntryCardConfig, getEntryColumns } from '../config';
import { useReviewQueue } from '../hooks';
import type { NotebookEntry } from '../types';
import { EntryDetailPanel } from './entry-detail';

// ═══════════════════════════════════════════════════════════════════════════
// REVIEW-QUEUE PAGE — the cross-notebook "to sign" inbox (#482). A standalone
// CollectionLayout over GET /notebooks/review-queue (entries awaiting a
// signature action by the current user). Selecting a row opens the shared
// EntryDetailPanel, whose lifecycle actions (sign / counter-sign) advance the
// AgDR-LOCAL-0011 state machine; useUpdateEntry invalidates the review-queue
// query, so a signed entry drops out of the list immediately.
// ═══════════════════════════════════════════════════════════════════════════

export function ReviewQueuePage() {
  const { t } = useTranslation();

  return (
    <CollectionLayout<NotebookEntry>
      moduleKey="notebook-review-queue"
      title={t('notebook.reviewQueue.title')}
      icon="clipboard-check"
      backTo="/lab/notebook"
      useData={useReviewQueue}
      columns={getEntryColumns}
      cardConfig={getEntryCardConfig}
      defaultSort={{ key: 'entryDate', direction: 'desc' }}
      collection={{ views: ['table', 'cards'] }}
      translations={{
        title: t('notebook.reviewQueue.title'),
        searchPlaceholder: t('notebook.entry.searchPlaceholder'),
        loading: t('common.loading'),
        error: t('modules.loadError'),
        errorDesc: t('modules.loadErrorDesc'),
        emptyTitle: t('notebook.reviewQueue.emptyTitle'),
        emptyDatabase: t('notebook.reviewQueue.emptyDesc'),
        searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
        filterNoMatch: t('modules.filterNoMatch'),
      }}
      renderDetail={({ item, onClose }) => <EntryDetailPanel entry={item} onClose={onClose} />}
    />
  );
}
