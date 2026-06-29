import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { AlertTriangle, Loader2, Share2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { isApiError } from '@/api/errors';
import { publicApi } from '@/api/http';
import { GridsBackground } from '@/components/common/backgrounds';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { clipboard } from '@/lib/clipboard';
import { triggerDownload } from '@/lib/export';
import { logger } from '@/lib/logger';

import { ShareContent } from './public-share-content';
import type { SharedItem } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PUBLIC SHARE VIEW PAGE - Accessible without auth via /s/:code
// Uses the public fetch client (`publicApi`, prefix /api/v1, no auth refresh).
// ═══════════════════════════════════════════════════════════════════════════

const ACCENT = HUGIN_PRIMARY;

export function SharedViewPage() {
  const { code } = useParams<{ code: string }>();
  const { t } = useTranslation();

  const [item, setItem] = useState<SharedItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'not_found' | 'expired' | 'limit_reached' | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const viewRecorded = useRef(false);

  useEffect(() => {
    if (!code) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch drives state transitions
    setLoading(true);
    setError(null);

    publicApi
      .get<SharedItem>(`/quickshare/d/${code}`)
      .then((res) => {
        const data = res.data;
        if (data.expired) {
          setError('expired');
        } else if (data.downloadLimitReached) {
          setError('limit_reached');
        } else {
          setItem(data);
          if (!viewRecorded.current) {
            viewRecorded.current = true;
            publicApi
              .post(`/quickshare/d/${code}/view`)
              .catch((err) => logger.warn('Failed to record view', err));
          }
        }
      })
      .catch((err) => {
        setError(isApiError(err) && err.status === 410 ? 'expired' : 'not_found');
      })
      .finally(() => setLoading(false));
  }, [code]);

  const handleCopyText = async () => {
    if (!item?.textContent) return;
    const ok = await clipboard.copy(item.textContent);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = async (fileId: number, filename: string) => {
    if (!code) return;
    setDownloadingFileId(fileId);
    try {
      const res = await publicApi.get<Blob>(`/quickshare/d/${code}/files/${fileId}/download`, {
        responseType: 'blob',
      });
      triggerDownload(res.data, filename || 'download');
    } catch (err) {
      logger.error('Failed to download file', err);
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleDownloadAll = async () => {
    if (!code || !item) return;
    setDownloadingAll(true);
    try {
      const res = await publicApi.get<Blob>(`/quickshare/d/${code}/download-all`, {
        responseType: 'blob',
      });
      triggerDownload(res.data, (item.title ?? `quickshare-${code}`) + '.zip');
    } catch (err) {
      logger.error('Failed to download archive', err);
    } finally {
      setDownloadingAll(false);
    }
  };

  const style: CSSProperties & Record<`--${string}`, string> = {
    '--module-accent': ACCENT,
    '--module-accent-subtle': `color-mix(in srgb, var(--module-accent) 15%, transparent)`,
    '--module-accent-muted': `color-mix(in srgb, var(--module-accent) 30%, transparent)`,
    '--color-ring': ACCENT,
    '--color-primary': ACCENT,
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden" style={style}>
      <GridsBackground />

      <div className="relative z-10 flex flex-1 flex-col">
        {/* Minimal header */}
        <header className="border-b border-border/40 bg-card">
          <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4 md:px-6">
            <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
              <Share2 className="h-5 w-5 text-[var(--module-accent)]" strokeWidth={1.5} />
              <span className="text-lg font-semibold">{'QuickShare'}</span>
            </Link>
          </div>
        </header>

        {/* Content */}
        <div className="flex flex-1 items-start justify-center px-4 py-8 md:py-12">
          <div className="w-full max-w-2xl">
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center py-20"
                >
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--module-accent)]" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    {t('quickshare.public.loading')}
                  </p>
                </motion.div>
              )}

              {!loading && error && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center py-20 text-center"
                >
                  <div className="mb-4 rounded-full bg-muted/50 p-4">
                    <AlertTriangle className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h2 className="mb-2 text-xl font-semibold">
                    {(() => {
                      if (error === 'expired') return t('quickshare.public.expiredTitle');
                      if (error === 'limit_reached') return t('quickshare.public.limitTitle');
                      return t('quickshare.public.notFoundTitle');
                    })()}
                  </h2>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    {(() => {
                      if (error === 'expired') return t('quickshare.public.expiredDesc');
                      if (error === 'limit_reached') return t('quickshare.public.limitDesc');
                      return t('quickshare.public.notFoundDesc');
                    })()}
                  </p>
                </motion.div>
              )}

              {!loading && !error && item && (
                <ShareContent
                  item={item}
                  copied={copied}
                  onCopyText={() => void handleCopyText()}
                  downloadingFileId={downloadingFileId}
                  onDownload={(fileId, filename) => void handleDownload(fileId, filename)}
                  downloadingAll={downloadingAll}
                  onDownloadAll={() => void handleDownloadAll()}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
