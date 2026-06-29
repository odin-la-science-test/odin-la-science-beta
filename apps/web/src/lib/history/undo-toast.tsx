import { ToastAction } from '@/components/ui/toast';
import { toast } from '@/hooks/use-toast';
import i18n from '@/i18n';
import { useHistoryStore } from '@/stores/history-store';

// ═══════════════════════════════════════════════════════════════════════════
// UNDO TOAST — post-delete feedback with a one-click Undo (AgDR-0197)
//
// A delete is the destructive, surprising action; this surfaces the otherwise
// hidden undo affordance the moment it happens (Gmail / Linear pattern), on every
// surface — including mobile / classic shell, where the keyboard shortcut and the
// IDE history panel are absent. Clicking Undo replays the recorded inverse
// (restore) through the module's command port and dismisses the toast.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Show a "Deleted — Undo" toast that reverses the just-recorded delete(s) in
 * `scope`. `count` > 1 (a batch delete) reverses every recorded command in the
 * batch — the N most recent — in one click.
 */
export function toastDeletedUndoable(scope: string, count = 1): void {
  let dismiss: () => void = () => undefined;
  const onUndo = async () => {
    for (let i = 0; i < count; i++) {
      await useHistoryStore.getState().undo(scope);
    }
    dismiss();
  };
  ({ dismiss } = toast({
    title:
      count > 1
        ? i18n.t('history.deletedToastMany', { total: count })
        : i18n.t('history.deletedToast'),
    action: <ToastAction onClick={() => void onUndo()}>{i18n.t('history.undo')}</ToastAction>,
  }));
}
