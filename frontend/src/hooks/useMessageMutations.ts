import { useMutation, useQueryClient } from '@tanstack/react-query';
import { messagesApi } from '@/api/messages.api';
import type { Message, Paginated } from '@/types/api';

export function useEditMessage(chatId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => {
      if (!chatId) throw new Error('chatId required');
      return messagesApi.edit(chatId, id, content);
    },
    onSuccess: (updated) => {
      if (!chatId) return;
      qc.setQueryData<{ pages: Paginated<Message>[]; pageParams: unknown[] }>(
        ['messages', chatId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((m) => (m.id === updated.id ? updated : m)),
            })),
          };
        },
      );
    },
  });
}

export function useDeleteMessage(chatId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      if (!chatId) throw new Error('chatId required');
      return messagesApi.remove(chatId, id);
    },
    onSuccess: (_void, id) => {
      if (!chatId) return;
      qc.setQueryData<{ pages: Paginated<Message>[]; pageParams: unknown[] }>(
        ['messages', chatId],
        (old) => {
          if (!old) return old;
          const now = new Date().toISOString();
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((m) =>
                m.id === id
                  ? { ...m, content: '', deletedAt: now, translations: [], reactions: [] }
                  : m,
              ),
            })),
          };
        },
      );
    },
  });
}
