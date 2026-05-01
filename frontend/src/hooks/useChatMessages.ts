import { useInfiniteQuery } from '@tanstack/react-query';
import { messagesApi } from '@/api/messages.api';
import type { Paginated, Message } from '@/types/api';

export function useChatMessages(chatId: string | undefined) {
  return useInfiniteQuery<Paginated<Message>>({
    queryKey: ['messages', chatId],
    enabled: !!chatId,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) =>
      messagesApi.list(chatId!, pageParam as string | undefined),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}
