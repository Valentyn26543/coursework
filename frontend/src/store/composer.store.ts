import { create } from 'zustand';

export type ComposerMode =
  | { kind: 'idle' }
  | {
      kind: 'reply';
      chatId: string;
      messageId: string;
      preview: string;
      authorName: string;
    }
  | {
      kind: 'edit';
      chatId: string;
      messageId: string;
      currentContent: string;
    };

interface ComposerState {
  mode: ComposerMode;
  setReply: (params: {
    chatId: string;
    messageId: string;
    preview: string;
    authorName: string;
  }) => void;
  setEdit: (params: {
    chatId: string;
    messageId: string;
    currentContent: string;
  }) => void;
  reset: (chatId?: string) => void;
}

export const useComposerStore = create<ComposerState>((set) => ({
  mode: { kind: 'idle' },
  setReply: (params) =>
    set({
      mode: { kind: 'reply', ...params },
    }),
  setEdit: (params) =>
    set({
      mode: { kind: 'edit', ...params },
    }),
  reset: (chatId) =>
    set((state) => {
      if (state.mode.kind === 'idle') return state;
      // If chatId is provided, only reset if it matches the current composer's chat
      if (chatId && 'chatId' in state.mode && state.mode.chatId !== chatId) {
        return state;
      }
      return { mode: { kind: 'idle' } };
    }),
}));
