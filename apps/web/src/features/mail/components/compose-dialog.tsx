import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Paperclip, Send, X } from 'lucide-react';

import type { UserSearchResult } from '@/api/endpoints/users';
import { usersApi } from '@/api/endpoints/users';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks';
import { formatFileSize } from '@/lib/format';

import { isAllowedMimeType } from '../allowed-mime-types';
import { useSendMail } from '../hooks';

interface Props {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function ComposeDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const sendMail = useSendMail();

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [recipientQuery, setRecipientQuery] = useState('');
  const [recipients, setRecipients] = useState<UserSearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<UserSearchResult[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const searchUsers = async (q: string) => {
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await usersApi.search(q);
      setSuggestions(res.data.filter((u) => !recipients.some((r) => r.id === u.id)));
    } catch {
      setSuggestions([]);
    }
  };

  const addRecipient = (u: UserSearchResult) => {
    setRecipients((prev) => [...prev, u]);
    setRecipientQuery('');
    setSuggestions([]);
  };

  const removeRecipient = (id: number) => setRecipients((prev) => prev.filter((r) => r.id !== id));

  const addFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;
    const accepted: File[] = [];
    for (const file of Array.from(newFiles)) {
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
    if (accepted.length > 0) setFiles((prev) => [...prev, ...accepted]);
  };

  const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSend = async () => {
    if (!subject.trim() || !body.trim() || recipients.length === 0) return;
    try {
      await sendMail.mutateAsync({
        subject: subject.trim(),
        body: body.trim(),
        recipientIds: recipients.map((r) => r.id),
        files,
      });
      setSubject('');
      setBody('');
      setRecipients([]);
      setFiles([]);
      onClose();
    } catch {
      toast({ title: t('common.error'), variant: 'destructive' });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('mail.compose')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Destinataires */}
          <div>
            <Label htmlFor="compose-to">{t('mail.to')}</Label>
            <div className="mt-1 flex flex-wrap gap-1 rounded-md border px-2 py-1 focus-within:ring-1 focus-within:ring-ring">
              {recipients.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium"
                >
                  {r.firstName} {r.lastName}
                  <button onClick={() => removeRecipient(r.id)} className="hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="compose-to"
                aria-label={t('mail.to')}
                value={recipientQuery}
                onChange={(e) => {
                  setRecipientQuery(e.target.value);
                  void searchUsers(e.target.value);
                }}
                placeholder={recipients.length === 0 ? t('mail.addRecipient') : ''}
                className="min-w-[120px] flex-1 border-0 bg-transparent p-0 text-sm outline-none"
              />
            </div>
            {suggestions.length > 0 && (
              <div className="mt-1 rounded-md border bg-popover shadow-md">
                {suggestions.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => addRecipient(u)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
                  >
                    {u.firstName} {u.lastName}
                    <span className="text-muted-foreground">{u.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sujet */}
          <div>
            <Label htmlFor="compose-subject">{t('mail.subject')}</Label>
            <Input
              id="compose-subject"
              className="mt-1"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t('mail.subjectPlaceholder')}
            />
          </div>

          {/* Corps */}
          <div>
            <Label htmlFor="compose-body">{t('mail.body')}</Label>
            <Textarea
              id="compose-body"
              className="mt-1 min-h-[160px]"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t('mail.bodyPlaceholder')}
            />
          </div>

          {/* Attachments */}
          {files.length > 0 && (
            <div className="space-y-1">
              {files.map((f, i) => (
                <div
                  key={`${f.name}-${f.size}`}
                  className="flex items-center justify-between rounded-md bg-muted px-3 py-1 text-sm"
                >
                  <span className="truncate">{f.name}</span>
                  <span className="ml-2 shrink-0 text-muted-foreground">
                    {formatFileSize(f.size)}
                  </span>
                  <button onClick={() => removeFile(i)} className="ml-2 hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Paperclip className="mr-2 h-4 w-4" />
            {t('mail.attachFile')}
          </Button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <Button
            onClick={() => void handleSend()}
            disabled={
              !subject.trim() || !body.trim() || recipients.length === 0 || sendMail.isPending
            }
          >
            {sendMail.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {sendMail.isPending ? t('common.sending') : t('mail.send')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
