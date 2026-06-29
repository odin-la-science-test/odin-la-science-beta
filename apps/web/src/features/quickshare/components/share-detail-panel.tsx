import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Archive,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  File,
  FileText,
  Loader2,
  UserCheck,
} from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { DetailPanelContent } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { clipboard } from '@/lib/clipboard';
import { triggerDownload } from '@/lib/export';
import { formatFileSize } from '@/lib/format';

import { downloadAll, downloadFile } from '../api';
import type { SharedItem } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SHARE DETAIL PANEL - View details of a shared item
// Renders content for CollectionLayout's detail portal
// ═══════════════════════════════════════════════════════════════════════════

interface ShareDetailPanelProps {
  item: SharedItem;
  onClose: () => void;
}

export function ShareDetailPanel({ item }: Readonly<ShareDetailPanelProps>) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const isText = item.type === 'TEXT';

  const shareLink = `${window.location.origin}/s/${item.shareCode}`;

  const copyLink = async () => {
    const ok = await clipboard.copy(shareLink);
    if (ok) {
      setCopied(true);
      toast({ title: t('quickshare.linkCopied') });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyTextContent = async () => {
    if (item.textContent) {
      const ok = await clipboard.copy(item.textContent);
      if (ok) toast({ title: t('quickshare.textCopied') });
    }
  };

  const handleDownload = async (fileId: number, filename: string) => {
    setDownloadingFileId(fileId);
    try {
      const response = await downloadFile(item.shareCode, fileId);
      triggerDownload(new Blob([response.data]), filename || 'download');
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('quickshare.downloadError'),
        variant: 'destructive',
      });
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleDownloadAll = async () => {
    setDownloadingAll(true);
    try {
      const response = await downloadAll(item.shareCode);
      triggerDownload(
        new Blob([response.data], { type: 'application/zip' }),
        (item.title ?? `quickshare-${item.shareCode}`) + '.zip',
      );
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('quickshare.downloadError'),
        variant: 'destructive',
      });
    } finally {
      setDownloadingAll(false);
    }
  };

  const formatSize = (bytes: number | null) => (bytes ? formatFileSize(bytes) : '');

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const fileCountKey = item.files.length > 1 ? 'quickshare.files' : 'quickshare.file';
  const title =
    item.title ??
    (isText ? t('quickshare.untitledText') : `${item.files.length} ${t(fileCountKey)}`);

  return (
    <DetailPanelContent
      title={title}
      subtitle={formatDate(item.createdAt)}
      icon={isText ? FileText : File}
    >
      <div className="space-y-4">
        {/* Share link */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t('quickshare.shareLink')}
          </label>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-muted/60 px-2 py-1.5 font-mono text-xs">
              {shareLink}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void copyLink()}
              className="shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border/40 bg-card p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              {isText ? <Eye className="h-3 w-3" /> : <Download className="h-3 w-3" />}
              {isText ? t('quickshare.views') : t('quickshare.downloads')}
            </div>
            <p className="text-lg font-semibold">
              {item.downloadCount}
              {item.maxDownloads != null && (
                <span className="text-xs font-normal text-muted-foreground">
                  {' '}
                  / {item.maxDownloads}
                </span>
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border/40 bg-card p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {t('quickshare.expiresLabel')}
            </div>
            <p className="text-sm font-medium">
              {(() => {
                if (!item.expiresAt) return t('quickshare.never');
                return item.expired ? t('quickshare.expired') : formatDate(item.expiresAt);
              })()}
            </p>
          </div>
        </div>

        {/* Direct recipient */}
        {item.recipientEmail && (
          <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-card px-3 py-2">
            <UserCheck className="h-4 w-4 shrink-0 text-[var(--module-accent)]" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{t('quickshare.sharedTo')}</p>
              <p className="truncate text-sm font-medium">{item.recipientEmail}</p>
            </div>
          </div>
        )}

        {/* File info or Text content */}
        {isText ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {t('quickshare.content')}
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void copyTextContent()}
                className="h-6 text-xs"
              >
                <Copy className="mr-1 h-3 w-3" />
                {t('quickshare.copyText')}
              </Button>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-border/40 bg-muted p-3">
              <pre className="font-mono text-sm break-words whitespace-pre-wrap">
                {item.textContent}
              </pre>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t('quickshare.fileInfo')} ({item.files.length})
            </label>
            <div className="space-y-2">
              {item.files.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-3 rounded-lg border border-border/40 bg-card p-3"
                >
                  <File className="h-4 w-4 shrink-0 text-blue-500" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.originalFilename}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatSize(file.fileSize ?? null)}
                      {file.contentType && ` · ${file.contentType}`}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDownload(file.id, file.originalFilename)}
                    disabled={
                      item.expired || item.downloadLimitReached || downloadingFileId === file.id
                    }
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
            </div>
            {item.files.length > 1 && (
              <Button
                onClick={() => void handleDownloadAll()}
                variant="accent"
                className="w-full"
                disabled={item.expired || item.downloadLimitReached || downloadingAll}
              >
                {downloadingAll ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Archive className="mr-2 h-4 w-4" />
                )}
                {t('quickshare.downloadAll')}
              </Button>
            )}
          </div>
        )}
      </div>
    </DetailPanelContent>
  );
}
