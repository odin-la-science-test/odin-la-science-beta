import { useTranslation } from 'react-i18next';
import { FileCheck, PenLine, Send, Undo2 } from 'lucide-react';

import { Button } from '@/components/ui';
import { toast } from '@/hooks/use-toast';
import { useAuthStore } from '@/stores/auth-store';

import { useUpdateEntry } from '../hooks';
import type { NotebookEntry, UpdateNotebookEntryRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ENTRY LIFECYCLE ACTIONS — the AgDR-LOCAL-0011 ELN signing state machine,
// surfaced as buttons. The transitions and the four-eyes rule are enforced
// server-side (NotebookService.enforceEntryLifecycle); this component only
// shows the moves the server will accept, so a click never round-trips to a
// 403. A counter-signature is a no-op status PUT (SIGNED → SIGNED) that the
// service detects and stamps — by design, the signer cannot counter-sign.
// ═══════════════════════════════════════════════════════════════════════════

type LifecycleStatus = NonNullable<UpdateNotebookEntryRequest['status']>;

interface EntryLifecycleActionsProps {
  entry: NotebookEntry;
}

export function EntryLifecycleActions({ entry }: Readonly<EntryLifecycleActionsProps>) {
  const { t } = useTranslation();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const updateMutation = useUpdateEntry(entry.notebookId);

  const transition = async (status: LifecycleStatus, successKey: string) => {
    try {
      await updateMutation.mutateAsync({ entryId: entry.id, data: { status } });
      toast({ title: t(successKey) });
    } catch {
      toast({ title: t('notebook.entry.lifecycle.error'), variant: 'destructive' });
    }
  };

  const pending = updateMutation.isPending;

  if (entry.status === 'DRAFT') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => void transition('IN_REVIEW', 'notebook.entry.lifecycle.submitted')}
        >
          <Send className="mr-1.5 h-3.5 w-3.5" />
          {t('notebook.entry.lifecycle.submit')}
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => void transition('SIGNED', 'notebook.entry.lifecycle.signed')}
        >
          <PenLine className="mr-1.5 h-3.5 w-3.5" />
          {t('notebook.entry.lifecycle.sign')}
        </Button>
      </div>
    );
  }

  if (entry.status === 'IN_REVIEW') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() => void transition('SIGNED', 'notebook.entry.lifecycle.signed')}
        >
          <PenLine className="mr-1.5 h-3.5 w-3.5" />
          {t('notebook.entry.lifecycle.sign')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => void transition('DRAFT', 'notebook.entry.lifecycle.reopened')}
        >
          <Undo2 className="mr-1.5 h-3.5 w-3.5" />
          {t('notebook.entry.lifecycle.reopen')}
        </Button>
      </div>
    );
  }

  // SIGNED — the four-eyes counter-signature is the only remaining move, and
  // only for a user who is NOT the original signer (the server rejects a
  // self-counter-sign). Once counter-signed, the entry is terminal.
  if (entry.status === 'SIGNED' && entry.counterSignedBy == null) {
    const isSigner = currentUserId != null && Number(currentUserId) === entry.signedBy;
    if (isSigner) {
      return (
        <p className="text-xs text-muted-foreground">
          {t('notebook.entry.lifecycle.awaitingCounterSign')}
        </p>
      );
    }
    return (
      <Button
        size="sm"
        disabled={pending}
        onClick={() => void transition('SIGNED', 'notebook.entry.lifecycle.counterSigned')}
      >
        <FileCheck className="mr-1.5 h-3.5 w-3.5" />
        {t('notebook.entry.lifecycle.counterSign')}
      </Button>
    );
  }

  return null;
}
