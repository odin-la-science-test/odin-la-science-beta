import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Lock } from 'lucide-react';

import { Button } from '@/components/ui';

import { useNotebookEntries } from '../hooks';
import { EntryCanvas } from './entry-canvas';

// ===============================================================
// NOTEBOOK CANVAS PAGE — full-height host for an entry's block canvas
// (route lab/notebook/:id/canvas/:entryId). Read-only once the entry leaves
// DRAFT (AgDR-LOCAL-0011), mirroring the backend guard.
// ===============================================================

export function NotebookCanvasPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id, entryId } = useParams();
  const notebookId = Number(id);
  const entryIdNum = Number(entryId);

  const { data: entries = [] } = useNotebookEntries(notebookId);
  const entry = entries.find((e) => e.id === entryIdNum);
  const readOnly = entry ? entry.status !== 'DRAFT' : true;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border/40 px-3 py-2">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => void navigate(`/lab/notebook/${notebookId}`)}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('notebook.back')}
        </Button>
        <span className="truncate text-sm font-medium">
          {entry?.title ?? t('notebook.canvas.title')}
        </span>
        {readOnly && (
          <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" />
            {t('notebook.canvas.readOnly')}
          </span>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <EntryCanvas notebookId={notebookId} entryId={entryIdNum} readOnly={readOnly} />
      </div>
    </div>
  );
}
