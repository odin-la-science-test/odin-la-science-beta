import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Trash2, Upload } from 'lucide-react';

import { ImageViewer } from '@/components/modules/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui';
import { toast } from '@/hooks';
import { cn } from '@/lib/utils';

import { useDeleteNoteImage, useUploadNoteImage } from '../hooks';

// ═══════════════════════════════════════════════════════════════════════════
// NOTE IMAGE SECTION — Upload, preview, and view note image with ImageViewer
// ═══════════════════════════════════════════════════════════════════════════

interface NoteImageSectionProps {
  noteId: number;
  imageUrl: string | null;
}

export function NoteImageSection({ noteId, imageUrl }: Readonly<NoteImageSectionProps>) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  const uploadMutation = useUploadNoteImage();
  const deleteMutation = useDeleteNoteImage();

  const handleUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      uploadMutation.mutate(
        { noteId, file },
        {
          onSuccess: () => toast({ title: t('notes.imageUploaded') }),
          onError: () => toast({ title: t('notes.imageUploadError'), variant: 'destructive' }),
        },
      );
      if (inputRef.current) inputRef.current.value = '';
    },
    [noteId, uploadMutation, t],
  );

  const handleDelete = useCallback(() => {
    deleteMutation.mutate(noteId, {
      onSuccess: () => toast({ title: t('notes.imageDeleted') }),
    });
  }, [noteId, deleteMutation, t]);

  // Build full URL for the image. Only used after the `if (!imageUrl) return` guard below,
  // so `imageUrl` is guaranteed truthy at every consumption site (no non-null assertion needed).
  const fullImageUrl = `${import.meta.env.VITE_API_BASE_URL || ''}${imageUrl ?? ''}`;

  if (!imageUrl) {
    return (
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploadMutation.isPending}
          className="h-7 w-full gap-1.5 text-xs"
        >
          <Upload className="h-3 w-3" />
          {uploadMutation.isPending ? t('common.loading') : t('notes.uploadImage')}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/tiff"
          onChange={handleUpload}
          className="hidden"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Thumbnail */}
      <button
        type="button"
        className={cn(
          'group relative w-full cursor-pointer overflow-hidden rounded-lg border border-border/30',
          'transition-colors hover:border-[var(--module-accent)]/50',
        )}
        onClick={() => setViewerOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setViewerOpen(true);
        }}
      >
        <img src={fullImageUrl} alt={t('notes.image')} className="h-32 w-full object-cover" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
          <Eye className="h-5 w-5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </button>

      {/* Actions */}
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploadMutation.isPending}
          className="h-7 flex-1 gap-1 text-xs"
        >
          <Upload className="h-3 w-3" />
          {t('notes.uploadImage')}
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              className="h-7 gap-1 text-xs text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('notes.deleteImage')}</AlertDialogTitle>
              <AlertDialogDescription>{t('notes.deleteImageConfirm')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={() => void handleDelete()}>
                {t('common.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/tiff"
          onChange={handleUpload}
          className="hidden"
        />
      </div>

      {/* Full ImageViewer dialog — governed Modal (AgDR-0229/LOCAL-0035: focused transient task → Modal/Sheet) */}
      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="w-[90vw] max-w-4xl">
          <DialogTitle className="sr-only">{t('notes.image')}</DialogTitle>
          <ImageViewer source={fullImageUrl} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
