import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileUp, Plus, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { toast } from '@/hooks';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB — mirrors backend @fastify/multipart limit

// ═══════════════════════════════════════════════════════════════════════════
// UPLOAD ZONE - Drag & drop multi-file upload component
// ═══════════════════════════════════════════════════════════════════════════

interface UploadZoneProps {
  onFilesChange: (files: File[]) => void;
  selectedFiles: File[];
  disabled?: boolean;
}

export function UploadZone({ onFilesChange, selectedFiles, disabled }: Readonly<UploadZoneProps>) {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    const oversized = arr.filter((f) => f.size > MAX_FILE_SIZE);
    if (oversized.length > 0) {
      toast({
        title: t('quickshare.fileTooLarge'),
        description: oversized.map((f) => f.name).join(', '),
        variant: 'destructive',
      });
    }
    const valid = arr.filter((f) => f.size <= MAX_FILE_SIZE);
    const existing = new Set(selectedFiles.map((f) => `${f.name}_${f.size}`));
    const unique = valid.filter((f) => !existing.has(`${f.name}_${f.size}`));
    if (unique.length > 0) {
      onFilesChange([...selectedFiles, ...unique]);
    }
  };

  const removeFile = (index: number) => {
    onFilesChange(selectedFiles.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    addFiles(e.dataTransfer.files);
  };

  const handleClick = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files);
    }
    e.target.value = '';
  };

  const totalSize = selectedFiles.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleChange}
        disabled={disabled}
      />

      {/* File list */}
      <AnimatePresence mode="sync">
        {selectedFiles.map((file, index) => (
          <motion.div
            key={`${file.name}_${file.size}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3"
          >
            <FileUp className="h-4 w-4 shrink-0 text-[var(--module-accent)]" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => removeFile(index)}
                  className="rounded p-1 transition-colors hover:bg-muted/80"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{t('common.remove')}</TooltipContent>
            </Tooltip>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Dropzone / Add more */}
      {selectedFiles.length === 0 ? (
        <button
          type="button"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleClick();
          }}
          disabled={disabled}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 p-8',
            'cursor-pointer rounded-lg border-2 border-dashed transition-all duration-200',
            isDragOver
              ? 'border-[var(--module-accent)] bg-[var(--module-accent-subtle)]'
              : 'border-border/50 hover:border-border hover:bg-muted/30',
            disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          <Upload className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
          <div className="text-center">
            <p className="text-sm font-medium">{t('quickshare.dropzone')}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t('quickshare.maxSize')}</p>
          </div>
        </button>
      ) : (
        <div className="flex items-center gap-3">
          <button
            onClick={handleClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            disabled={disabled}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
              'border border-dashed border-border/50 hover:border-border hover:bg-muted/30',
              'cursor-pointer text-muted-foreground transition-all',
              isDragOver && 'border-[var(--module-accent)] bg-[var(--module-accent-subtle)]',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <Plus className="h-4 w-4" />
            {t('quickshare.addMore')}
          </button>
          <span className="text-xs text-muted-foreground">
            {selectedFiles.length}{' '}
            {selectedFiles.length > 1 ? t('quickshare.files') : t('quickshare.file')} ·{' '}
            {formatFileSize(totalSize)}
          </span>
        </div>
      )}
    </div>
  );
}
