import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// CHAT STORE — Transient UI state for the chat module.
//
// Server state (conversations, unread count, connection liveness) lives in the
// TanStack Query layer + the socket, NOT here. This store holds only ephemeral
// view state the query layer does not own.
// ═══════════════════════════════════════════════════════════════════════════

interface ChatState {
  activeConversationId: number | null;
  newConversationOpen: boolean;
  /** Channel member inspector (Secondary region, AgDR-0229/LOCAL-0035) open state. */
  memberPanelOpen: boolean;

  setActiveConversation: (id: number | null) => void;
  setNewConversationOpen: (open: boolean) => void;
  setMemberPanelOpen: (open: boolean) => void;
  toggleMemberPanel: () => void;
}

export const useChatStore = create<ChatState>()((set) => ({
  activeConversationId: null,
  newConversationOpen: false,
  memberPanelOpen: false,

  setActiveConversation: (id) => set({ activeConversationId: id }),
  setNewConversationOpen: (open) => set({ newConversationOpen: open }),
  setMemberPanelOpen: (open) => set({ memberPanelOpen: open }),
  toggleMemberPanel: () => set((s) => ({ memberPanelOpen: !s.memberPanelOpen })),
}));
