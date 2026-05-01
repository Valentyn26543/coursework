import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth.store';
import { usePresenceStore } from '@/store/presence.store';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import type {
  Chat,
  ChatMemberSummary,
  ChatReadPayload,
  Message,
  MessageDeletedPayload,
  MessageDeliveredPayload,
  Paginated,
  ReactionUpdatePayload,
  TranslationFeedbackBroadcast,
} from '@/types/api';

type MessagesQuery = { pages: Paginated<Message>[]; pageParams: unknown[] };

function patchMessages(
  qc: ReturnType<typeof useQueryClient>,
  chatId: string,
  patcher: (m: Message) => Message,
) {
  qc.setQueryData<MessagesQuery>(['messages', chatId], (old) => {
    if (!old) return old;
    return {
      ...old,
      pages: old.pages.map((page) => ({
        ...page,
        items: page.items.map(patcher),
      })),
    };
  });
}

export function useSocket() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const setOnline = usePresenceStore((s) => s.setOnline);
  const setOffline = usePresenceStore((s) => s.setOffline);
  const setTyping = usePresenceStore((s) => s.setTyping);

  useEffect(() => {
    if (!accessToken) return;
    const socket = connectSocket(accessToken);

    socket.on('message:new', (message: Message) => {
      queryClient.setQueryData<MessagesQuery>(
        ['messages', message.chatId],
        (old) => {
          if (!old) return old;
          const pages = [...old.pages];
          const first = pages[0];
          if (first && first.items.some((m) => m.id === message.id)) return old;
          pages[0] = first
            ? { ...first, items: [message, ...first.items] }
            : { items: [message], nextCursor: null };
          return { ...old, pages };
        },
      );
      const myId = useAuthStore.getState().user?.id;
      const isMine = message.senderId === myId;
      queryClient.setQueryData<Chat[]>(['chats'], (old) => {
        if (!old) return old;
        return old
          .map((c) =>
            c.id === message.chatId
              ? {
                  ...c,
                  lastMessage: message,
                  updatedAt: message.createdAt,
                  unreadCount: isMine ? 0 : (c.unreadCount ?? 0) + 1,
                }
              : c,
          )
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
          );
      });
    });

    socket.on('message:edited', (message: Message) => {
      patchMessages(queryClient, message.chatId, (m) =>
        m.id === message.id ? message : m,
      );
      queryClient.setQueryData<Chat[]>(['chats'], (old) => {
        if (!old) return old;
        return old.map((c) =>
          c.lastMessage?.id === message.id ? { ...c, lastMessage: message } : c,
        );
      });
    });

    socket.on('message:deleted', (payload: MessageDeletedPayload) => {
      patchMessages(queryClient, payload.chatId, (m) =>
        m.id === payload.id
          ? {
              ...m,
              content: '',
              deletedAt: payload.deletedAt,
              translations: [],
              reactions: [],
            }
          : m,
      );
      queryClient.setQueryData<Chat[]>(['chats'], (old) => {
        if (!old) return old;
        return old.map((c) =>
          c.lastMessage?.id === payload.id
            ? { ...c, lastMessage: { ...c.lastMessage!, deletedAt: payload.deletedAt, content: '' } }
            : c,
        );
      });
    });

    socket.on('reaction:updated', (payload: ReactionUpdatePayload) => {
      const data = queryClient.getQueryData<MessagesQuery>([
        'messages',
        // chatId not in payload — find via cache scan
      ]);
      // Scan all message caches and patch the matching message
      const queries = queryClient.getQueriesData<MessagesQuery>({ queryKey: ['messages'] });
      for (const [key, q] of queries) {
        if (!q) continue;
        const chatId = (key as unknown[])[1] as string | undefined;
        if (!chatId) continue;
        if (q.pages.some((p) => p.items.some((m) => m.id === payload.messageId))) {
          patchMessages(queryClient, chatId, (m) =>
            m.id === payload.messageId ? { ...m, reactions: payload.reactions } : m,
          );
        }
      }
      void data;
    });

    socket.on('message:delivered', (payload: MessageDeliveredPayload) => {
      patchMessages(queryClient, payload.chatId, (m) => {
        if (!payload.messageIds.includes(m.id)) return m;
        if (m.deliveredTo.includes(payload.userId)) return m;
        return { ...m, deliveredTo: [...m.deliveredTo, payload.userId] };
      });
    });

    socket.on('chat:read', (payload: ChatReadPayload) => {
      // Find the read marker's createdAt to mark all earlier messages as read
      const data = queryClient.getQueryData<MessagesQuery>([
        'messages',
        payload.chatId,
      ]);
      if (!data) return;
      let cutoff: string | null = null;
      for (const page of data.pages) {
        for (const m of page.items) {
          if (m.id === payload.lastReadMessageId) {
            cutoff = m.createdAt;
            break;
          }
        }
        if (cutoff) break;
      }
      if (!cutoff) return;
      const cutoffMs = new Date(cutoff).getTime();
      patchMessages(queryClient, payload.chatId, (m) => {
        if (m.readBy.includes(payload.userId)) return m;
        if (new Date(m.createdAt).getTime() <= cutoffMs) {
          return { ...m, readBy: [...m.readBy, payload.userId] };
        }
        return m;
      });
      // Also update the chat member's lastReadMessageId so future reactions to it work
      queryClient.setQueryData<Chat>(['chat', payload.chatId], (old) => {
        if (!old) return old;
        return {
          ...old,
          members: old.members.map((mm: ChatMemberSummary) =>
            mm.userId === payload.userId
              ? { ...mm, lastReadMessageId: payload.lastReadMessageId }
              : mm,
          ),
        };
      });
    });

    socket.on('translation:feedback', (payload: TranslationFeedbackBroadcast) => {
      // Best-effort: patch any matching translation we have cached, regardless of chat
      const queries = queryClient.getQueriesData<MessagesQuery>({ queryKey: ['messages'] });
      for (const [key, q] of queries) {
        if (!q) continue;
        const chatId = (key as unknown[])[1] as string | undefined;
        if (!chatId) continue;
        if (
          !q.pages.some((p) =>
            p.items.some((m) => m.id === payload.messageId),
          )
        ) {
          continue;
        }
        patchMessages(queryClient, chatId, (m) => {
          if (m.id !== payload.messageId) return m;
          return {
            ...m,
            translations: m.translations.map((t) =>
              t.id === payload.translationId
                ? { ...t, upvotes: payload.upvotes, downvotes: payload.downvotes }
                : t,
            ),
          };
        });
      }
    });

    socket.on(
      'presence:update',
      (payload: { userId: string; status: 'online' | 'offline' }) => {
        if (payload.status === 'online') setOnline(payload.userId);
        else setOffline(payload.userId);
      },
    );

    socket.on(
      'typing:update',
      (payload: { chatId: string; userId: string; isTyping: boolean }) => {
        setTyping(payload.chatId, payload.userId, payload.isTyping);
      },
    );

    return () => {
      disconnectSocket();
    };
  }, [accessToken, queryClient, setOnline, setOffline, setTyping]);
}
