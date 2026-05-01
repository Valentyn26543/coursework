import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reactionsApi } from '@/api/reactions.api';
import type { Message, Paginated, ReactionGroup } from '@/types/api';

function patchMessageReactions(
  qc: ReturnType<typeof useQueryClient>,
  chatId: string,
  messageId: string,
  reactions: ReactionGroup[],
) {
  qc.setQueryData<{ pages: Paginated<Message>[]; pageParams: unknown[] }>(
    ['messages', chatId],
    (old) => {
      if (!old) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((m) =>
            m.id === messageId ? { ...m, reactions } : m,
          ),
        })),
      };
    },
  );
}

export function useReactions(chatId: string | undefined) {
  const qc = useQueryClient();

  const add = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: string; emoji: string }) =>
      reactionsApi.add(messageId, emoji),
    onSuccess: (data) => {
      if (!chatId) return;
      patchMessageReactions(qc, chatId, data.messageId, data.reactions);
    },
  });

  const remove = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: string; emoji: string }) =>
      reactionsApi.remove(messageId, emoji),
    onSuccess: (data) => {
      if (!chatId) return;
      patchMessageReactions(qc, chatId, data.messageId, data.reactions);
    },
  });

  return { add, remove };
}
