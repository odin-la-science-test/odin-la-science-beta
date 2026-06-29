import { useTranslation } from 'react-i18next';
import { Download, FileText } from 'lucide-react';

import type { MessageAttachmentDto } from '@/api/generated/schemas';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

import { isImageMimeType } from '../attachments';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE ATTACHMENTS — inline thumbnails (images) + download chips (other)
//
// `downloadUrl` is a RELATIVE api path (`messaging/chat-files/<key>/download`);
// the full authenticated GET is `/api/v1/<downloadUrl>`. Auth rides on the
// httpOnly cookie sent automatically with same-origin requests, so a plain
// anchor / <img src> carries auth — mirrors mail's downloadAttachment pattern.
// ═══════════════════════════════════════════════════════════════════════════

function fullUrl(downloadUrl: string): string {
  return `/api/v1/${downloadUrl}`;
}

interface MessageAttachmentsProps {
  readonly attachments: readonly MessageAttachmentDto[];
  /** Right-align (own DM bubbles) so chips/thumbnails hug the message side. */
  readonly alignEnd?: boolean;
}

export function MessageAttachments({ attachments, alignEnd = false }: MessageAttachmentsProps) {
  const { t } = useTranslation();

  if (attachments.length === 0) return null;

  return (
    <div className={cn('mt-1 flex flex-col gap-1.5', alignEnd && 'items-end')}>
      {attachments.map((att) => {
        const url = fullUrl(att.downloadUrl);
        if (isImageMimeType(att.mimeType)) {
          return (
            <TooltipProvider key={att.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-fit overflow-hidden rounded-lg border border-border/40"
                  >
                    <img
                      src={url}
                      alt={att.filename}
                      loading="lazy"
                      className="max-h-64 max-w-[280px] object-cover"
                    />
                  </a>
                </TooltipTrigger>
                <TooltipContent>{att.filename}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }
        return (
          <a
            key={att.id}
            href={url}
            download={att.filename}
            className="group/att flex max-w-[280px] items-center gap-2.5 rounded-lg border border-border/40 bg-card px-3 py-2 transition-colors hover:border-border hover:bg-muted/50"
          >
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{att.filename}</p>
              <p className="text-xs text-muted-foreground">{formatFileSize(att.size)}</p>
            </div>
            <Download className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="sr-only">{t('chat.downloadAttachment')}</span>
          </a>
        );
      })}
    </div>
  );
}
