import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import DOMPurify from 'dompurify';
import { Download, Loader2, Paperclip, Reply, Send, Trash2, X } from 'lucide-react';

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
} from '@/components/ui';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

import { isAllowedMimeType } from '../allowed-mime-types';
import { mailApi } from '../api';
import { useDeleteThread, useMailThread, useReplyMail } from '../hooks';
import type { MailAttachment, MailMessage } from '../types';
import { participantFullName } from '../types';

interface Props {
  readonly threadId: number;
  readonly onDeleted: () => void;
}

export function ThreadDetail({ threadId, onDeleted }: Props) {
  const { t } = useTranslation();
  const { data: thread, isLoading } = useMailThread(threadId);
  const replyMail = useReplyMail(threadId);
  const deleteThread = useDeleteThread();

  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const removeReplyFile = (idx: number) =>
    setReplyFiles((prev) => prev.filter((_, j) => j !== idx));

  if (isLoading || !thread) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      </div>
    );
  }

  const handleReply = async () => {
    if (!replyBody.trim()) return;
    try {
      await replyMail.mutateAsync({ body: replyBody.trim(), files: replyFiles });
      setReplyBody('');
      setReplyFiles([]);
      setReplyOpen(false);
    } catch {
      toast({ title: t('common.error'), variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteThread.mutateAsync(threadId);
      setShowDeleteDialog(false);
      onDeleted();
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('common.deleteError'),
        variant: 'destructive',
      });
    }
  };

  const downloadAttachment = (att: MailAttachment, mailId: number) => {
    const url = mailApi.getAttachmentUrl(mailId, att.id);
    const a = document.createElement('a');
    a.href = `/api/v1${url}`;
    a.download = att.originalFilename;
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between border-b px-6 py-4">
        <h2 className="text-lg font-semibold">{thread.subject}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => setShowDeleteDialog(true)}
          disabled={deleteThread.isPending}
          aria-label={t('common.delete')}
        >
          {deleteThread.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-0 overflow-y-auto">
        {thread.mails.map((mail, idx) => (
          <MailMessageCard
            key={mail.id}
            mail={mail}
            defaultExpanded={idx === thread.mails.length - 1}
            onDownloadAttachment={(att) => downloadAttachment(att, mail.id)}
          />
        ))}
      </div>

      {/* Reply zone */}
      <div className="border-t p-4">
        {replyOpen ? (
          <div className="space-y-2">
            <Textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder={t('mail.replyPlaceholder')}
              className="min-h-[100px]"
              autoFocus
            />
            {replyFiles.length > 0 && (
              <div className="space-y-1">
                {replyFiles.map((f, i) => (
                  <div
                    key={`${f.name}-${f.size}`}
                    className="flex items-center justify-between rounded-md bg-muted px-3 py-1 text-sm"
                  >
                    <span className="truncate">{f.name}</span>
                    <span className="ml-2 text-muted-foreground">{formatFileSize(f.size)}</span>
                    <button
                      onClick={() => removeReplyFile(i)}
                      aria-label={t('common.remove')}
                      className="ml-2 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Paperclip className="mr-2 h-3 w-3" />
                {t('mail.attachFile')}
              </Button>
              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (!e.target.files) return;
                  const accepted: File[] = [];
                  for (const file of Array.from(e.target.files)) {
                    if (isAllowedMimeType(file.type)) {
                      accepted.push(file);
                    } else {
                      toast({
                        title: t('mail.invalidMimeType', { filename: file.name }),
                        description: t('mail.invalidMimeTypeDescription'),
                        variant: 'destructive',
                      });
                    }
                  }
                  if (accepted.length > 0) setReplyFiles((prev) => [...prev, ...accepted]);
                  e.target.value = '';
                }}
              />
              <Button
                size="sm"
                onClick={() => void handleReply()}
                disabled={!replyBody.trim() || replyMail.isPending}
              >
                {replyMail.isPending ? (
                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                ) : (
                  <Send className="mr-2 h-3 w-3" />
                )}
                {replyMail.isPending ? t('common.sending') : t('mail.send')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReplyOpen(false);
                  setReplyBody('');
                  setReplyFiles([]);
                }}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setReplyOpen(true)}>
            <Reply className="mr-2 h-4 w-4" />
            {t('mail.reply')}
          </Button>
        )}
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('mail.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('mail.deleteDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()} variant="destructive">
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Individual message card ──────────────────────────────────────────────────

function MailMessageCard({
  mail,
  defaultExpanded,
  onDownloadAttachment,
}: {
  readonly mail: MailMessage;
  readonly defaultExpanded: boolean;
  readonly onDownloadAttachment: (att: MailAttachment) => void;
}) {
  const { i18n } = useTranslation();
  const dateLocale = i18n.language.startsWith('fr') ? fr : enUS;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const initials = `${mail.sender.firstName[0]}${mail.sender.lastName[0]}`.toUpperCase();

  return (
    <div className={cn('border-b px-6 py-4', !mail.isRead && 'bg-muted/30')}>
      <button
        className="flex w-full items-start gap-3 text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium">{participantFullName(mail.sender)}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {format(new Date(mail.createdAt), 'PPp', { locale: dateLocale })}
            </span>
          </div>
          {!expanded && (
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {DOMPurify.sanitize(mail.body, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).slice(0, 100)}
            </p>
          )}
        </div>
      </button>

      {expanded && (
        <div className="mt-3 pl-11">
          <p className="text-sm whitespace-pre-wrap">
            {DOMPurify.sanitize(mail.body, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })}
          </p>

          {mail.attachments.length > 0 && (
            <>
              <Separator className="my-3" />
              <div className="flex flex-wrap gap-2">
                {mail.attachments.map((att) => (
                  <button
                    key={att.id}
                    onClick={() => onDownloadAttachment(att)}
                    className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="max-w-[200px] truncate">{att.originalFilename}</span>
                    <span className="text-muted-foreground">{formatFileSize(att.size)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
