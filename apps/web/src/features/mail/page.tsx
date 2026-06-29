import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ArrowLeft, Inbox, Mail, Send } from 'lucide-react';

import { createMasterDetailPage, type MasterDetailId } from '@/lib/create-master-detail-page';
import { cn } from '@/lib/utils';

import { ComposeDialog } from './components/compose-dialog';
import { ThreadDetail } from './components/thread-detail';
import { ThreadList } from './components/thread-list';
import { useMailInbox, useMailSent, useMailUnreadCount } from './hooks';
import { type MailFolder, useMailUiStore } from './stores/mail-ui-store';

// ═══════════════════════════════════════════════════════════════════════════
// MAIL PAGE — master-detail / real-time-comm paradigm (AgDR-LOCAL-0034).
//
// Declared on `createMasterDetailPage`: the folder rail + thread list are the
// master, the thread is the detail, thread selection is the URL (`?thread=`),
// and compose is the declared create action. Folder + compose state live in a
// module-owned UI store (the shell does not model them).
// ═══════════════════════════════════════════════════════════════════════════

function useThreadSelection() {
  const [params, setParams] = useSearchParams();
  const threadParam = params.get('thread');
  return {
    selectedId: threadParam ? Number(threadParam) : null,
    select: (id: MasterDetailId | null) => setParams(id == null ? {} : { thread: String(id) }),
  };
}

function FolderButton({
  icon,
  label,
  active,
  badge,
  onClick,
}: Readonly<{
  icon: ReactNode;
  label: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
}>) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
        active && 'bg-accent font-medium',
      )}
    >
      {icon}
      <span className="flex-1 text-left">{label}</span>
      {badge != null && (
        <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
          {badge}
        </span>
      )}
    </button>
  );
}

function MailRail() {
  const { t } = useTranslation();
  const [, setParams] = useSearchParams();
  const folder = useMailUiStore((s) => s.folder);
  const setFolder = useMailUiStore((s) => s.setFolder);
  const { data: unreadCount = 0 } = useMailUnreadCount();

  const go = (next: MailFolder) => {
    setFolder(next);
    setParams({}); // switching folders clears the selected thread
  };

  return (
    <nav className="space-y-1 p-3">
      <FolderButton
        icon={<Inbox className="h-4 w-4" />}
        label={t('mail.inbox')}
        active={folder === 'inbox'}
        badge={unreadCount > 0 ? unreadCount : undefined}
        onClick={() => go('inbox')}
      />
      <FolderButton
        icon={<Send className="h-4 w-4" />}
        label={t('mail.sent')}
        active={folder === 'sent'}
        onClick={() => go('sent')}
      />
    </nav>
  );
}

function MailThreadList({
  selectedId,
  onSelect,
}: Readonly<{ selectedId: number | null; onSelect: (id: number | null) => void }>) {
  const { t } = useTranslation();
  const folder = useMailUiStore((s) => s.folder);
  const { data: inboxData, isLoading: inboxLoading } = useMailInbox();
  const { data: sentData, isLoading: sentLoading } = useMailSent();
  const threads = folder === 'inbox' ? (inboxData?.data ?? []) : (sentData?.data ?? []);
  const loading = folder === 'inbox' ? inboxLoading : sentLoading;

  return (
    <>
      <div className="border-b border-border/30 px-4 py-3">
        <h2 className="font-semibold">{folder === 'inbox' ? t('mail.inbox') : t('mail.sent')}</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        <ThreadList
          threads={threads}
          selectedId={selectedId}
          onSelect={onSelect}
          loading={loading}
        />
      </div>
    </>
  );
}

function MailThreadDetail({
  threadId,
  onBack,
}: Readonly<{ threadId: number; onBack: () => void }>) {
  const { t } = useTranslation();
  return (
    <div className="flex h-full flex-col">
      {/* Mobile back-to-list (the master pane is hidden on mobile while a thread is open) */}
      <button
        onClick={onBack}
        className="flex shrink-0 items-center gap-1.5 border-b border-border/30 px-3 py-2 text-sm text-muted-foreground lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('mail.inbox')}
      </button>
      <div className="min-h-0 flex-1">
        <ThreadDetail threadId={threadId} onDeleted={onBack} />
      </div>
    </div>
  );
}

function MailEmptyState() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
      <Mail className="h-10 w-10 opacity-30" />
      <p className="text-sm">{t('mail.selectThread')}</p>
    </div>
  );
}

function MailCompose() {
  const open = useMailUiStore((s) => s.composeOpen);
  const setOpen = useMailUiStore((s) => s.setComposeOpen);
  return <ComposeDialog open={open} onClose={() => setOpen(false)} />;
}

export const MailPage = createMasterDetailPage({
  moduleKey: 'mail',
  iconName: 'mail',
  titleKey: 'mail.title',
  backTo: '/lab',
  useSelection: useThreadSelection,
  renderRail: () => <MailRail />,
  renderList: ({ selectedId, onSelect }) => (
    <MailThreadList
      selectedId={selectedId === null ? null : Number(selectedId)}
      onSelect={onSelect}
    />
  ),
  renderDetail: ({ selectedId, onBack }) => (
    <MailThreadDetail threadId={Number(selectedId)} onBack={onBack} />
  ),
  renderEmpty: () => <MailEmptyState />,
  createAction: {
    labelKey: 'mail.compose',
    icon: 'square-pen',
    onTrigger: () => useMailUiStore.getState().setComposeOpen(true),
  },
  renderOverlays: () => <MailCompose />,
});

export default MailPage;
