import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// ONLINE USERS STORE — Tracks connected users via SSE
//
// Fed by SSE "presence" events and the initial REST fallback.
// Not persisted — in-memory only.
// ═══════════════════════════════════════════════════════════════════════════

interface OnlineUsersState {
  onlineUserIds: Set<number>;
  setOnlineUsers: (ids: number[]) => void;
  isOnline: (userId: number) => boolean;
}

export const useOnlineUsersStore = create<OnlineUsersState>((set, get) => ({
  onlineUserIds: new Set<number>(),

  setOnlineUsers: (ids: number[]) => {
    set({ onlineUserIds: new Set(ids) });
  },

  isOnline: (userId: number) => {
    return get().onlineUserIds.has(userId);
  },
}));

/** Convenience hook to check whether a user is online */
export function useIsUserOnline(userId: number): boolean {
  return useOnlineUsersStore((s) => s.onlineUserIds.has(userId));
}
