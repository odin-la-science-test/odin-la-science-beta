import { useTranslation } from 'react-i18next';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE DELETE DIALOG — Confirmation dialog before deleting a message
// ═══════════════════════════════════════════════════════════════════════════

interface MessageDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function MessageDeleteDialog({
  open,
  onOpenChange,
  onConfirm,
}: Readonly<MessageDeleteDialogProps>) {
  const { t } = useTranslation();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('chat.confirmDeleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{t('chat.confirmDeleteDesc')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} variant="destructive">
            {t('chat.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
