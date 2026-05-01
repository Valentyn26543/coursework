import { useEffect, useImperativeHandle, useMemo, useRef, forwardRef } from 'react';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import { useChatMessages } from '@/hooks/useChatMessages';
import { MessageItem } from './MessageItem';
import type { Chat, Message } from '@/types/api';

interface Props {
  chatId: string;
  chat: Chat | null;
}

export interface MessageListHandle {
  jumpTo: (messageId: string) => void;
}

export const MessageList = forwardRef<MessageListHandle, Props>(
  function MessageList({ chatId, chat }, ref) {
    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
      useChatMessages(chatId);
    const virtuoso = useRef<VirtuosoHandle>(null);
    const prevCountRef = useRef(0);

    const messages = useMemo<Message[]>(() => {
      const flat = data?.pages.flatMap((p) => p.items) ?? [];
      return [...flat].reverse();
    }, [data]);

    useEffect(() => {
      const count = messages.length;
      if (count > prevCountRef.current && prevCountRef.current > 0) {
        virtuoso.current?.scrollToIndex({ index: count - 1, behavior: 'smooth' });
      }
      prevCountRef.current = count;
    }, [messages.length]);

    useImperativeHandle(
      ref,
      () => ({
        jumpTo: (messageId: string) => {
          const idx = messages.findIndex((m) => m.id === messageId);
          if (idx >= 0) {
            virtuoso.current?.scrollToIndex({
              index: idx,
              align: 'center',
              behavior: 'smooth',
            });
          }
        },
      }),
      [messages],
    );

    if (isLoading) {
      return (
        <div className="flex h-full items-center justify-center text-sm text-neutral-500">
          Loading messages…
        </div>
      );
    }

    if (messages.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-sm text-neutral-500">
          No messages yet — say hi.
        </div>
      );
    }

    return (
      <Virtuoso
        ref={virtuoso}
        className="h-full"
        data={messages}
        initialTopMostItemIndex={messages.length - 1}
        followOutput="smooth"
        startReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        computeItemKey={(_i, m) => m.id}
        itemContent={(i, m) => {
          const prev = messages[i - 1];
          const grouped =
            prev?.senderId === m.senderId &&
            !m.deletedAt &&
            !prev?.deletedAt &&
            !m.parentId;
          return (
            <div className="px-4 py-0.5">
              <MessageItem
                message={m}
                grouped={grouped}
                chatId={chatId}
                chat={chat}
                onJumpToMessage={(id) => {
                  const idx = messages.findIndex((x) => x.id === id);
                  if (idx >= 0) {
                    virtuoso.current?.scrollToIndex({
                      index: idx,
                      align: 'center',
                      behavior: 'smooth',
                    });
                  }
                }}
              />
            </div>
          );
        }}
        components={{
          Header: () =>
            isFetchingNextPage ? (
              <div className="py-2 text-center text-xs text-neutral-500">Loading more…</div>
            ) : null,
        }}
      />
    );
  },
);
