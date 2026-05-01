import { create } from 'zustand';

interface PresenceState {
  onlineUserIds: Set<string>;
  typingByChat: Map<string, Set<string>>;
  setOnline: (userId: string) => void;
  setOffline: (userId: string) => void;
  setTyping: (chatId: string, userId: string, isTyping: boolean) => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  onlineUserIds: new Set(),
  typingByChat: new Map(),
  setOnline: (userId) =>
    set((s) => {
      const next = new Set(s.onlineUserIds);
      next.add(userId);
      return { onlineUserIds: next };
    }),
  setOffline: (userId) =>
    set((s) => {
      const next = new Set(s.onlineUserIds);
      next.delete(userId);
      return { onlineUserIds: next };
    }),
  setTyping: (chatId, userId, isTyping) =>
    set((s) => {
      const map = new Map(s.typingByChat);
      const set2 = new Set(map.get(chatId) ?? []);
      if (isTyping) set2.add(userId);
      else set2.delete(userId);
      map.set(chatId, set2);
      return { typingByChat: map };
    }),
}));
