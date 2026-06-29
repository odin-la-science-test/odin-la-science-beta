import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Combine, Loader2 } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
} from '@/components/ui';
import { toast } from '@/hooks';

import { useMergePdfs, useMyPdfDocuments } from '../hooks';

// ═══════════════════════════════════════════════════════════════════════════
// PDF MERGE — context-bar button that opens an ordered multi-select merge dialog
// ═══════════════════════════════════════════════════════════════════════════

export function PdfMergeButton() {
  const { t } = useTranslation();
  const { data: documents } = useMyPdfDocuments();
  const mergeMutation = useMergePdfs();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [name, setName] = useState('');

  const docs = documents ?? [];

  const toggle = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleMerge = async () => {
    if (selected.length < 2) {
      toast({ title: t('pdfToolkit.merge.needTwo'), variant: 'destructive' });
      return;
    }
    try {
      await mergeMutation.mutateAsync({ sourceIds: selected, name: name.trim() || undefined });
      toast({ title: t('pdfToolkit.merge.done') });
      setOpen(false);
      setSelected([]);
      setName('');
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('pdfToolkit.merge.error'),
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 text-xs"
        onClick={() => setOpen(true)}
        disabled={docs.length < 2}
      >
        <Combine className="h-3 w-3" />
        {t('pdfToolkit.merge.button')}
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pdfToolkit.merge.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('pdfToolkit.merge.desc')}</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="max-h-64 space-y-1 overflow-y-auto">
            {docs.map((doc) => {
              const order = selected.indexOf(doc.id);
              return (
                <label
                  key={doc.id}
                  className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={order !== -1}
                    onChange={() => toggle(doc.id)}
                    className="h-4 w-4"
                  />
                  <span className="flex-1 truncate text-sm">{doc.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {t('pdfToolkit.detail.pageCount', { count: doc.pageCount })}
                  </span>
                  {order !== -1 && (
                    <span className="text-xs font-medium text-[color:var(--module-accent)]">
                      #{order + 1}
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('pdfToolkit.merge.namePlaceholder')}
          />

          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleMerge();
              }}
              disabled={selected.length < 2 || mergeMutation.isPending}
            >
              {mergeMutation.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {t('pdfToolkit.merge.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
