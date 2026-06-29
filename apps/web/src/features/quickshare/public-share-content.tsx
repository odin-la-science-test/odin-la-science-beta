import { useTranslation } from 'react-i18next';
import {
  Archive,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  File,
  FileDown,
  FileText,
  Loader2,
} from 'lucide-react';
import { motion } from 'motion/react';

import { Button } from '@/components/ui';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

import { formatDate } from './public-page-utils';
import type { SharedItem } from './types';

// ─── Share content card (loaded state) ───

interface ShareContentProps {
  item: SharedItem;
  copied: boolean;
  onCopyText: () => void;
  downloadingFileId: number | null;
  onDownload: (fileId: number, filename: string) => void;
  downloadingAll: boolean;
  onDownloadAll: () => void;
}

export function ShareContent({
  item,
  copied,
  onCopyText,
  downloadingFileId,
  onDownload,
  downloadingAll,
  onDownloadAll,
}: Readonly<ShareContentProps>) {
  const { t } = useTranslation();
  const isText = item.type === 'TEXT';
  const filesLabel = t(item.files.length > 1 ? 'quickshare.files' : 'quickshare.file');
  const defaultTitle = isText ? t('quickshare.untitledText') : `${item.files.length} ${filesLabel}`;
  const displayTitle = item.title ?? defaultTitle;

  return (
    <motion.div
      key="content"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-5"
    >
      {/* Card header */}
      <div className="overflow-hidden rounded-xl border border-border/40 bg-card">
        {/* Title bar */}
        <div className="flex items-center gap-3 border-b border-border/30 px-5 py-4">
          <div className="rounded-lg bg-[var(--module-accent-subtle)] p-2">
            {isText ? (
              <FileText className="h-5 w-5 text-[var(--module-accent)]" />
            ) : (
              <FileDown className="h-5 w-5 text-[var(--module-accent)]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold">{displayTitle}</h1>
            <p className="text-xs text-muted-foreground">{formatDate(item.createdAt)}</p>
          </div>
        </div>

        {/* Meta row */}
        <div className="flex items-center gap-4 bg-muted/30 px-5 py-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            {isText ? <Eye className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {item.downloadCount}{' '}
            {isText ? t('quickshare.views').toLowerCase() : t('quickshare.downloads').toLowerCase()}
          </span>
          {item.expiresAt && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {t('quickshare.public.expiresOn')} {formatDate(item.expiresAt)}
            </span>
          )}
          {!isText && item.files.length > 0 && (
            <span>
              {item.files.length}{' '}
              {t(item.files.length > 1 ? 'quickshare.files' : 'quickshare.file')}
            </span>
          )}
        </div>

        {/* Content body */}
        <div className="p-5">
          {isText ? (
            <div className="space-y-3">
              <pre
                className={cn(
                  'font-mono text-sm break-words whitespace-pre-wrap',
                  'max-h-[60vh] overflow-y-auto rounded-lg border border-border/40 bg-muted p-4',
                )}
              >
                {item.textContent}
              </pre>
              <Button onClick={onCopyText} variant="outline" size="sm" className="w-full">
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-4 w-4 text-green-500" />
                    {t('quickshare.textCopied')}
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-4 w-4" />
                    {t('quickshare.copyText')}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {item.files.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-3 rounded-lg border border-border/40 bg-muted/40 p-3"
                >
                  <File
                    className="h-4 w-4 shrink-0 text-[var(--module-accent)]"
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.originalFilename}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.fileSize ?? 0)}
                      {file.contentType && ` · ${file.contentType}`}
                    </p>
                  </div>
                  <Button
                    onClick={() => onDownload(file.id, file.originalFilename)}
                    disabled={downloadingFileId === file.id}
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                  >
                    {downloadingFileId === file.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              ))}
              {item.files.length > 1 && (
                <Button
                  onClick={onDownloadAll}
                  disabled={downloadingAll}
                  variant="accent"
                  className="w-full"
                >
                  {downloadingAll ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Archive className="mr-1.5 h-4 w-4" />
                  )}
                  {t('quickshare.downloadAll')}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Powered by footer */}
      <p className="text-center text-xs text-muted-foreground/60">
        {t('quickshare.public.poweredBy')}
      </p>
    </motion.div>
  );
}
