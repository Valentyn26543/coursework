import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { MessageList, type MessageListHandle } from '@/components/chat/MessageList';
import { MessageInput } from '@/components/chat/MessageInput';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { ChatMembersDialog } from '@/components/chat/ChatMembersDialog';
import { SearchPanel } from '@/components/chat/SearchPanel';
import { Avatar } from '@/components/ui/Avatar';
import { chatsApi } from '@/api/chats.api';
import { useAuthStore } from '@/store/auth.store';
import { useComposerStore } from '@/store/composer.store';
import { usePresenceStore } from '@/store/presence.store';
import { getSocket } from '@/lib/socket';
import { useChatMessages } from '@/hooks/useChatMessages';
import type { Chat } from '@/types/api';

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const me = useAuthStore((s) => s.user);
  const onlineIds = usePresenceStore((s) => s.onlineUserIds);
  const resetComposer = useComposerStore((s) => s.reset);
  const listRef = useRef<MessageListHandle>(null);

  const { data: chat } = useQuery({
    queryKey: ['chat', id],
    queryFn: () => chatsApi.get(id!),
    enabled: !!id,
  });

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    socket?.emit('chat:join', { chatId: id });
    return () => {
      socket?.emit('chat:leave', { chatId: id });
      resetComposer(id);
    };
  }, [id, resetComposer]);

  const queryClient = useQueryClient();
  const { data: messagesData } = useChatMessages(id);
  const newestId = messagesData?.pages?.[0]?.items?.[0]?.id;
  const lastMarkedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!id || !newestId) return;
    if (lastMarkedRef.current === newestId) return;
    lastMarkedRef.current = newestId;
    chatsApi
      .markRead(id, newestId)
      .then(() => {
        queryClient.setQueryData<Chat[]>(['chats'], (old) =>
          old ? old.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)) : old,
        );
      })
      .catch(() => {
        lastMarkedRef.current = null;
      });
  }, [id, newestId, queryClient]);

  const [membersOpen, setMembersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  if (!id) return null;

  const other = chat?.type === 'DIRECT'
    ? chat.members.find((m) => m.userId !== me?.id)?.user
    : null;
  const title =
    chat?.type === 'GROUP' ? chat.name ?? 'Group' : other?.username ?? 'Chat';
  const subtitle = chat?.type === 'GROUP'
    ? `${chat.members.length} members`
    : other
      ? onlineIds.has(other.id) ? 'online' : 'offline'
      : '';

  return (
    <AppShell>
      <div className="relative flex h-full min-h-0 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-neutral-800/60 px-4">
          {chat?.type === 'GROUP' ? (
            <button
              onClick={() => setMembersOpen(true)}
              className="group flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <Avatar name={title} src={null} size="sm" languageCode={null} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-[16px] font-semibold text-neutral-50">
                  {title}
                </div>
                <div className="font-mono text-[11px] text-neutral-500">{subtitle}</div>
              </div>
              <Users className="h-4 w-4 text-neutral-500 transition-colors group-hover:text-neutral-300" />
            </button>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar
                name={title}
                src={other?.avatarUrl ?? null}
                size="sm"
                online={other ? onlineIds.has(other.id) : undefined}
                languageCode={other?.primaryLanguage}
              />
              <div className="min-w-0">
                <div className="truncate font-display text-[16px] font-semibold text-neutral-50">
                  {title}
                </div>
                <div className="font-mono text-[11px] text-neutral-500">{subtitle}</div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="rounded-full p-2 text-neutral-400 transition-colors hover:bg-neutral-900/60 hover:text-neutral-100"
            aria-label="Search messages"
            title="Search messages"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1">
          <MessageList ref={listRef} chatId={id} chat={chat ?? null} />
        </div>

        <TypingIndicator chatId={id} />
        <MessageInput chatId={id} />

        <SearchPanel
          chatId={id}
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelect={(messageId) => {
            // Best-effort scroll if message is in current page
            requestAnimationFrame(() => listRef.current?.jumpTo(messageId));
          }}
        />
      </div>

      <ChatMembersDialog
        open={membersOpen}
        onOpenChange={setMembersOpen}
        chat={chat ?? null}
      />
    </AppShell>
  );
}
