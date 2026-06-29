import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { useVideoCall } from '@/features/video-call/hooks';
import { toast } from '@/hooks/use-toast';
import { formatFileSize } from '@/lib/format';
import { useAuthStore } from '@/stores';

import {
  MAX_ATTACHMENT_SIZE,
  MAX_ATTACHMENTS_PER_MESSAGE,
  validateAttachments,
} from '../attachments';
import {
  chatKeys,
  useConversations,
  useDeleteMessage,
  useEditMessage,
  useMarkAsRead,
  useMessages,
  useSendMessage,
  useSendMessageWithAttachments,
  useToggleReaction,
} from '../hooks';
import { useChatStore } from '../stores/chat-store';
import type { Message, Page } from '../types';
import { getDisplayName } from '../utils';
import { MessageBubble } from './message-bubble';
import { MessageThreadHeader } from './message-thread-header';
import { MessageThreadInput } from './message-thread-input';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE THREAD — Main chat area with messages and input
// ═══════════════════════════════════════════════════════════════════════════

interface MessageThreadProps {
  conversationId: number;
}

function formatDateSeparator(dateStr: string, t: (key: string) => string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return t('chat.today');
  if (isYesterday) return t('chat.yesterday');
  return date.toLocaleDateString();
}

export function MessageThread({ conversationId }: Readonly<MessageThreadProps>) {
  const { t } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const {
    data: messagesData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMessages(conversationId);
  const { data: conversations } = useConversations();
  const sendMessage = useSendMessage(conversationId);
  const sendWithAttachments = useSendMessageWithAttachments(conversationId);
  const editMessage = useEditMessage(conversationId);
  const deleteMessage = useDeleteMessage(conversationId);
  const toggleReaction = useToggleReaction(conversationId);
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [mentionActive, setMentionActive] = useState(false);
  const mentionListboxId = `mention-listbox-${useId()}`;
  const { startCall, status: callStatus } = useVideoCall();
  const [activeContextMenuId, setActiveContextMenuId] = useState<number | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const markAsRead = useMarkAsRead();
  const queryClient = useQueryClient();

  const conversation = conversations?.find((c) => c.id === conversationId);

  // Flatten all pages and reverse: backend returns DESC (newest first),
  // we need ASC for display (oldest at top, newest at bottom)
  const messages: Message[] = messagesData
    ? messagesData.pages.flatMap((page) => [...page.data]).reverse()
    : [];

  const displayName = conversation ? getDisplayName(conversation, currentUser?.id) : '';
  const memberCount = conversation?.members.length ?? 0;

  // Track previous message count to detect new incoming messages
  const prevMessageCountRef = useRef(messages.length);
  // Track whether this is the initial load (for auto-scroll to bottom)
  const isInitialLoadRef = useRef(true);

  // Auto-scroll to bottom on initial load and when sending a new message
  useEffect(() => {
    if (isInitialLoadRef.current && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView();
      isInitialLoadRef.current = false;
    } else if (messages.length > prevMessageCountRef.current) {
      // New message added (sent or received) — scroll to bottom
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMessageCountRef.current = messages.length;
  }, [messages.length]);

  // Reset initial load flag + clear staged attachments when switching
  // conversations (staged files must never leak across conversations).
  useEffect(() => {
    isInitialLoadRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional cross-conversation reset keyed on conversationId, not a render-derived value
    setAttachments([]);
    setAttachmentError(null);
  }, [conversationId]);

  // Auto-markAsRead when new messages arrive and this conversation is active
  useEffect(() => {
    if (messages.length > 0) {
      markAsRead.mutate(conversationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- markAsRead is a stable TanStack mutation ref, not a reactive value
  }, [messages.length, conversationId]);

  // Scroll-to-top detection: load older messages when user scrolls to the top
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    const container = scrollContainerRef.current;
    if (!sentinel || !container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          // Save scroll position before loading more
          const prevScrollHeight = container.scrollHeight;
          void fetchNextPage().then(() => {
            // Restore scroll position after new messages are prepended
            requestAnimationFrame(() => {
              const newScrollHeight = container.scrollHeight;
              container.scrollTop += newScrollHeight - prevScrollHeight;
            });
          });
        }
      },
      { root: container, threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleRetry = useCallback(
    (msg: Message) => {
      // Remove the failed message from cache, then resend
      queryClient.setQueryData<InfiniteData<Page<Message>>>(
        chatKeys.messages(conversationId),
        (old) => {
          if (!old) return old;
          const newPages = old.pages.map((page) => ({
            ...page,
            data: page.data.filter((m) => m.id !== msg.id),
          }));
          return { ...old, pages: newPages };
        },
      );
      sendMessage.mutate({ content: msg.content });
    },
    [conversationId, queryClient, sendMessage],
  );

  const handleDeleteUnsent = useCallback(
    (msg: Message) => {
      // Remove the failed message from cache
      queryClient.setQueryData<InfiniteData<Page<Message>>>(
        chatKeys.messages(conversationId),
        (old) => {
          if (!old) return old;
          const newPages = old.pages.map((page) => ({
            ...page,
            data: page.data.filter((m) => m.id !== msg.id),
          }));
          return { ...old, pages: newPages };
        },
      );
    },
    [conversationId, queryClient],
  );

  const handleEditMessage = useCallback(
    (messageId: number, newContent: string) => {
      editMessage.mutate({ messageId, content: newContent });
    },
    [editMessage],
  );

  const handleDeleteMessage = useCallback(
    (messageId: number) => {
      deleteMessage.mutate(messageId);
    },
    [deleteMessage],
  );

  // Check if current user is OWNER of the group (can delete others' messages)
  const isGroupOwner =
    (conversation?.type === 'GROUP' || conversation?.type === 'CHANNEL') &&
    conversation.members.some((m) => m.userId === Number(currentUser?.id) && m.role === 'OWNER');

  const handleAddFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const { accepted, rejected } = validateAttachments(attachments, Array.from(fileList));
      if (accepted.length > 0) {
        setAttachments((prev) => [...prev, ...accepted]);
      }
      if (rejected.length > 0) {
        const first = rejected[0]!;
        const message = (() => {
          if (first.reason === 'type')
            return t('chat.attachmentTypeError', { filename: first.file.name });
          if (first.reason === 'size')
            return t('chat.attachmentSizeError', {
              filename: first.file.name,
              max: formatFileSize(MAX_ATTACHMENT_SIZE),
            });
          return t('chat.attachmentCountError', { max: MAX_ATTACHMENTS_PER_MESSAGE });
        })();
        setAttachmentError(message);
      } else {
        setAttachmentError(null);
      }
    },
    [attachments, t],
  );

  const handleRemoveFile = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError(null);
  }, []);

  const isSending = sendMessage.isPending || sendWithAttachments.isPending;

  const handleSend = useCallback(() => {
    if (isSending) return;
    // Strip trailing whitespace/newlines but preserve leading and internal ones
    const cleaned = content.trimEnd();
    const hasFiles = attachments.length > 0;
    // Reject empty messages — unless there is at least one attachment.
    if (!cleaned.trim() && !hasFiles) return;

    const resetComposer = () => {
      setContent('');
      setReplyingTo(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    };

    if (hasFiles) {
      sendWithAttachments.mutate(
        { files: attachments, content: cleaned, replyToId: replyingTo?.id },
        {
          onSuccess: () => {
            setAttachments([]);
            setAttachmentError(null);
            resetComposer();
          },
          onError: (err) => {
            // Keep the typed text + staged files so the user can retry.
            toast({
              title: getApiErrorDetail(err) ?? t('chat.attachmentUploadError'),
              variant: 'destructive',
            });
          },
        },
      );
      return;
    }

    sendMessage.mutate({ content: cleaned, replyToId: replyingTo?.id });
    resetComposer();
  }, [content, attachments, isSending, sendMessage, sendWithAttachments, replyingTo, t]);

  const handleMentionSelect = useCallback(
    (user: { firstName: string; lastName: string; email: string }, mentionStart: number) => {
      const before = content.slice(0, mentionStart);
      const after = content.slice(cursorPosition);
      const newContent = `${before}@${user.email} ${after}`;
      setContent(newContent);
      setMentionActive(false);
      // Set cursor position after the inserted mention
      const newCursorPos = mentionStart + user.email.length + 2; // +2 for @ and space
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.selectionStart = newCursorPos;
          textareaRef.current.selectionEnd = newCursorPos;
        }
      }, 0);
    },
    [content, cursorPosition],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // If mention autocomplete is active, let it handle Enter/Tab/Arrow keys
      if (mentionActive && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab')) {
        return; // Let the autocomplete handle these
      }
      if (mentionActive && e.key === 'Enter') {
        return; // Let the autocomplete handle Enter for selection
      }
      if (mentionActive && e.key === 'Escape') {
        e.preventDefault();
        setMentionActive(false);
        return;
      }
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        // Enter = send message
        e.preventDefault();
        e.stopPropagation();
        handleSend();
      }
      // Ctrl+Enter or Shift+Enter = new line (default textarea behavior)
    },
    [handleSend, mentionActive],
  );

  const handleFormSubmit = useCallback(
    (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      handleSend();
    },
    [handleSend],
  );

  const setActiveConversation = useChatStore((s) => s.setActiveConversation);
  const toggleMemberPanel = useChatStore((s) => s.toggleMemberPanel);

  // Pre-compute date separators to avoid mutable variable in render
  const dateSeparators = new Set<number>();
  {
    let prevDateKey = '';
    for (const msg of messages) {
      const dateKey = new Date(msg.createdAt).toDateString();
      if (dateKey !== prevDateKey) {
        dateSeparators.add(msg.id);
        prevDateKey = dateKey;
      }
    }
  }

  return (
    <div className="flex h-full min-w-0 flex-1">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <MessageThreadHeader
          conversation={conversation}
          displayName={displayName}
          memberCount={memberCount}
          callStatus={callStatus}
          onStartCall={() => {
            const participantIds = conversation?.members.map((m) => m.userId) ?? [];
            void startCall(conversationId, participantIds);
          }}
          onBack={() => setActiveConversation(null)}
          onToggleMemberPanel={toggleMemberPanel}
        />

        {/* Messages area */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-3">
          {/* Top sentinel for infinite scroll — triggers loading older messages */}
          <div ref={topSentinelRef} className="h-1" />

          {/* Loading indicator for older messages */}
          {isFetchingNextPage && (
            <div className="flex items-center justify-center py-3">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="ml-2 text-xs text-muted-foreground">{t('chat.loadingOlder')}</span>
            </div>
          )}

          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-muted-foreground">{t('chat.noMessages')}</p>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            {messages.map((msg) => {
              const showDateSeparator = dateSeparators.has(msg.id);
              const isOwn = msg.senderId === Number(currentUser?.id);
              return (
                <div key={msg.id} className="flex flex-col items-start">
                  {showDateSeparator && (
                    <div className="my-4 flex w-full items-center gap-3">
                      <div className="h-px flex-1 bg-border/30" />
                      <span className="text-[10px] font-medium text-muted-foreground/60">
                        {formatDateSeparator(msg.createdAt, t)}
                      </span>
                      <div className="h-px flex-1 bg-border/30" />
                    </div>
                  )}
                  <MessageBubble
                    message={msg}
                    isOwn={isOwn}
                    conversationId={conversationId}
                    conversationType={conversation?.type}
                    isGroupOwner={isGroupOwner || false}
                    activeContextMenuId={activeContextMenuId}
                    onContextMenuChange={setActiveContextMenuId}
                    editingMessageId={editingMessageId}
                    onEditingChange={setEditingMessageId}
                    onRetry={handleRetry}
                    onDeleteUnsent={handleDeleteUnsent}
                    onEdit={handleEditMessage}
                    onDelete={handleDeleteMessage}
                    onReply={setReplyingTo}
                    onToggleReaction={(msgId, emoji) =>
                      toggleReaction.mutate({ messageId: msgId, emoji })
                    }
                    currentUserId={Number(currentUser?.id)}
                  />
                </div>
              );
            })}
          </div>
          <div ref={messagesEndRef} />
        </div>

        <MessageThreadInput
          content={content}
          setContent={setContent}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          cursorPosition={cursorPosition}
          setCursorPosition={setCursorPosition}
          mentionActive={mentionActive}
          setMentionActive={setMentionActive}
          mentionListboxId={mentionListboxId}
          textareaRef={textareaRef}
          isPending={isSending}
          attachments={attachments}
          attachmentError={attachmentError}
          onAddFiles={handleAddFiles}
          onRemoveFile={handleRemoveFile}
          onMentionSelect={handleMentionSelect}
          onKeyDown={handleKeyDown}
          onFormSubmit={handleFormSubmit}
        />
      </div>
    </div>
  );
}
