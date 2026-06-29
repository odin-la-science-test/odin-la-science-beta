import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageIcon, Upload, X } from 'lucide-react';

import { FormSection, ImageViewer } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// IMAGE ANALYSIS SECTION — Load a local image and analyze with ImageViewer
// ═══════════════════════════════════════════════════════════════════════════

export function ImageAnalysisSection() {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (f.type.startsWith('image/')) setFile(f);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  return (
    <FormSection id="image-analysis" title={t('biotools.imageAnalysis.title')} delay={6}>
      <p className="mb-4 text-xs text-muted-foreground">
        {t('biotools.imageAnalysis.description')}
      </p>

      {!file ? (
        /* Drop zone */
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- drag-and-drop file zone; the <label> wraps a native file <input> (the keyboard-accessible control), the drag handlers are a supplementary pointer affordance
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            'flex w-full cursor-pointer flex-col items-center justify-center gap-3 py-12',
            'rounded-lg border-2 border-dashed transition-colors',
            dragOver
              ? 'border-[var(--module-accent)] bg-[var(--module-accent)]/5'
              : 'border-border/40 hover:border-border/70',
          )}
        >
          <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
          <div className="text-center">
            <p className="text-sm text-muted-foreground">{t('biotools.imageAnalysis.dropzone')}</p>
            <p className="mt-1 text-xs text-muted-foreground/60">
              {t('biotools.imageAnalysis.dropzoneHint')}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground">
            <Upload className="h-3.5 w-3.5" />
            {t('biotools.imageAnalysis.selectFile')}
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleInputChange}
            className="hidden"
          />
        </label>
      ) : (
        /* Image loaded — show viewer + reset */
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="max-w-[200px] truncate text-xs text-muted-foreground">
              {file.name}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFile(null);
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive"
            >
              <X className="h-3 w-3" />
              {t('biotools.imageAnalysis.reset')}
            </Button>
          </div>
          <ImageViewer source={file} />
        </div>
      )}
    </FormSection>
  );
}
