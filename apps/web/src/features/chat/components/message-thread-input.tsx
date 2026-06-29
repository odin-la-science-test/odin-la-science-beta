import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Image as ImageIcon, Paperclip, Send, Smile, X } from 'lucide-react';

import {
  Button,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

import { CHAT_ATTACHMENT_ACCEPT, isImageMimeType } from '../attachments';
import type { Message } from '../types';
import { EmojiPicker } from './emoji-picker';
import { extractMentionQuery, MentionAutocomplete } from './mention-autocomplete';

interface MessageThreadInputProps {
  readonly content: string;
  readonly setContent: (value: string) => void;
  readonly replyingTo: Message | null;
  readonly setReplyingTo: (msg: Message | null) => void;
  readonly cursorPosition: number;
  readonly setCursorPosition: (pos: number) => void;
  readonly mentionActive: boolean;
  readonly setMentionActive: (active: boolean) => void;
  readonly mentionListboxId: string;
  readonly textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  readonly isPending: boolean;
  /** Files staged for the next send (before upload). */
  readonly attachments: readonly File[];
  /** Inline attachment error (limits/type), or null. */
  readonly attachmentError: string | null;
  readonly onAddFiles: (files: FileList | null) => void;
  readonly onRemoveFile: (index: number) => void;
  readonly onMentionSelect: (
    user: { firstName: string; lastName: string; email: string },
    mentionStart: number,
  ) => void;
  readonly onKeyDown: (e: React.KeyboardEvent) => void;
  readonly onFormSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}

export function MessageThreadInput({
  content,
  setContent,
  replyingTo,
  setReplyingTo,
  cursorPosition,
  setCursorPosition,
  mentionActive,
  setMentionActive,
  mentionListboxId,
  textareaRef,
  isPending,
  attachments,
  attachmentError,
  onAddFiles,
  onRemoveFile,
  onMentionSelect,
  onKeyDown,
  onFormSubmit,
}: MessageThreadInputProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Allow sending when there is text OR at least one staged attachment.
  const canSend = (content.trim().length > 0 || attachments.length > 0) && !isPending;

  return (
    <>
      {replyingTo && (
        <div className="flex items-center gap-2 border-t border-border/30 bg-muted/30 px-4 py-2">
          <div className="min-w-0 flex-1 border-l-2 border-[var(--module-accent)] pl-2">
            <span className="text-xs font-semibold">{replyingTo.senderName}</span>
            <p className="truncate text-xs text-muted-foreground">
              {replyingTo.content.slice(0, 80)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => setReplyingTo(null)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Staged attachment chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border/30 px-4 pt-3">
          {attachments.map((file, index) => (
            <div
              key={`${file.name}-${file.size}-${index}`}
              className="flex max-w-[220px] items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-xs"
            >
              {isImageMimeType(file.type) ? (
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate font-medium">{file.name}</span>
              <span className="shrink-0 text-muted-foreground">{formatFileSize(file.size)}</span>
              <button
                type="button"
                onClick={() => onRemoveFile(index)}
                disabled={isPending}
                className="shrink-0 text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                aria-label={t('chat.removeAttachment')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Inline attachment error (does not clear the typed text) */}
      {attachmentError && (
        <div className="px-4 pt-2 text-xs text-destructive" role="alert">
          {attachmentError}
        </div>
      )}

      <form
        onSubmit={onFormSubmit}
        className="flex shrink-0 items-end gap-2 border-t border-border/30 px-4 py-3 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-3"
        data-tour="message-input"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={CHAT_ATTACHMENT_ACCEPT}
          className="hidden"
          onChange={(e) => {
            onAddFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPending}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 w-8 shrink-0 text-muted-foreground"
              >
                <Paperclip className="h-4 w-4" />
                <span className="sr-only">{t('chat.attachFile')}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('chat.attachFile')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <EmojiPicker
          onSelect={(emoji) => {
            setContent(content + emoji);
            textareaRef.current?.focus();
          }}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground"
            >
              <Smile className="h-4 w-4" />
              <span className="sr-only">{t('chat.emoji')}</span>
            </Button>
          }
        />
        <div className="relative flex-1">
          <MentionAutocomplete
            inputValue={content}
            cursorPosition={cursorPosition}
            active={mentionActive}
            onSelect={onMentionSelect}
            onClose={() => setMentionActive(false)}
            textareaRef={textareaRef}
            listboxId={mentionListboxId}
          />
          <Textarea
            ref={textareaRef}
            value={content}
            aria-controls={mentionListboxId}
            aria-expanded={mentionActive}
            aria-autocomplete="list"
            onChange={(e) => {
              const newValue = e.target.value;
              const newCursor = e.target.selectionStart;
              setContent(newValue);
              setCursorPosition(newCursor);
              const mentionInfo = extractMentionQuery(newValue, newCursor);
              setMentionActive(!!mentionInfo);
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onKeyDown={onKeyDown}
            onSelect={(e) => {
              const target = e.currentTarget;
              setCursorPosition(target.selectionStart);
              const mentionInfo = extractMentionQuery(content, target.selectionStart);
              setMentionActive(!!mentionInfo);
            }}
            placeholder={t('chat.typeMessage')}
            className="max-h-[120px] resize-none overflow-y-auto"
            autoComplete="off"
            rows={1}
          />
        </div>
        <Button
          type="submit"
          variant="default"
          size="icon"
          disabled={!canSend}
          className={cn(
            'h-9 w-9 shrink-0',
            'bg-[var(--module-accent)] text-white hover:bg-[var(--module-accent)]/90',
          )}
        >
          <Send className="h-4 w-4" />
          <span className="sr-only">{t('chat.send')}</span>
        </Button>
      </form>
    </>
  );
}
