import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';

import { createMasterDetailPage } from '@/lib/create-master-detail-page';

import { ChannelMemberPanel } from './components/channel-member-panel';
import { ConversationList } from './components/conversation-list';
import { MessageThread } from './components/message-thread';
import { NewConversationDialog } from './components/new-conversation-dialog';
import { useBlockedUsers, useConversations } from './hooks';
import { useChatStore } from './stores/chat-store';

// ═══════════════════════════════════════════════════════════════════════════
// CHAT PAGE — master-detail / real-time-comm paradigm (AgDR-LOCAL-0034)
//
// Declared on the shell-blessed `createMasterDetailPage` factory: the module
// declares its master list (ConversationList), detail (MessageThread), empty
// state, the create action, and its overlays — the shell handles the chrome,
// the create surface (LOCAL-0025), and the mobile master↔detail toggle.
// ═══════════════════════════════════════════════════════════════════════════

function useBlockedUserIds() {
  const { data: blockedUsers } = useBlockedUsers();
  return useMemo(() => new Set(blockedUsers?.map((b) => b.userId) ?? []), [blockedUsers]);
}

function EmptyState() {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/30">
        <MessageCircle className="h-6 w-6 text-muted-foreground/60" />
      </div>
      <p className="text-sm text-muted-foreground">{t('chat.selectConversation')}</p>
    </div>
  );
}

function ChatList({
  selectedId,
  onSelect,
}: Readonly<{ selectedId: number | null; onSelect: (id: number | null) => void }>) {
  return (
    <ConversationList
      selectedId={selectedId}
      onSelect={onSelect}
      blockedUserIds={useBlockedUserIds()}
    />
  );
}

function ChatThread({ conversationId }: Readonly<{ conversationId: number }>) {
  return <MessageThread conversationId={conversationId} />;
}

/** Channel member inspector — the master-detail trailing Secondary region (AgDR-0229/LOCAL-0035). */
function ChatInspector({ conversationId }: Readonly<{ conversationId: number }>) {
  const { data: conversations } = useConversations();
  const open = useChatStore((s) => s.memberPanelOpen);
  const setOpen = useChatStore((s) => s.setMemberPanelOpen);
  const blockedUserIds = useBlockedUserIds();
  const conversation = conversations?.find((c) => c.id === conversationId);
  if (conversation?.type !== 'CHANNEL') return null;
  return (
    <ChannelMemberPanel
      conversation={conversation}
      open={open}
      onClose={() => setOpen(false)}
      blockedUserIds={blockedUserIds}
    />
  );
}

function ChatOverlays() {
  const open = useChatStore((s) => s.newConversationOpen);
  const setOpen = useChatStore((s) => s.setNewConversationOpen);
  return <NewConversationDialog open={open} onOpenChange={setOpen} />;
}

export const ChatPage = createMasterDetailPage({
  moduleKey: 'messaging',
  iconName: 'message-circle',
  titleKey: 'chat.title',
  backTo: '/lab',
  useSelection: () => {
    const selectedId = useChatStore((s) => s.activeConversationId);
    const setActive = useChatStore((s) => s.setActiveConversation);
    return { selectedId, select: (id) => setActive(id === null ? null : Number(id)) };
  },
  renderList: ({ selectedId, onSelect }) => (
    <ChatList selectedId={selectedId === null ? null : Number(selectedId)} onSelect={onSelect} />
  ),
  renderDetail: ({ selectedId }) => <ChatThread conversationId={Number(selectedId)} />,
  renderInspector: ({ selectedId }) => <ChatInspector conversationId={Number(selectedId)} />,
  renderEmpty: () => <EmptyState />,
  createAction: {
    labelKey: 'chat.newConversation',
    icon: 'message-circle-plus',
    onTrigger: () => useChatStore.getState().setNewConversationOpen(true),
  },
  renderOverlays: () => <ChatOverlays />,
});

export default ChatPage;
