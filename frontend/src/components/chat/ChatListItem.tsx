import { Avatar } from '@/components/ui/Avatar';
import { cn, formatRelative } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { usePresenceStore } from '@/store/presence.store';
import type { Chat } from '@/types/api';

interface Props {
  chat: Chat;
  active?: boolean;
  onClick?: () => void;
}

export function ChatListItem({ chat, active, onClick }: Props) {
  const me = useAuthStore((s) => s.user);
  const onlineIds = usePresenceStore((s) => s.onlineUserIds);

  const other =
    chat.type === 'DIRECT'
      ? chat.members.find((m) => m.userId !== me?.id)?.user
      : null;

  const title = chat.type === 'GROUP' ? chat.name ?? 'Group' : other?.username ?? 'Direct chat';
  const isOnline = other ? onlineIds.has(other.id) : undefined;
  const preview = chat.lastMessage?.content ?? 'No messages yet';
  const time = chat.lastMessage?.createdAt
    ? formatRelative(chat.lastMessage.createdAt)
    : '';

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 border-b border-neutral-900/50 px-3 py-3 text-left transition-colors',
        'hover:bg-neutral-900/60',
        active && 'bg-neutral-900',
      )}
    >
      <Avatar
        name={title}
        src={other?.avatarUrl ?? null}
        size="md"
        online={isOnline}
        languageCode={other?.primaryLanguage}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-display text-[15px] font-medium text-neutral-50">
            {title}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-neutral-500">{time}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-neutral-400">{preview}</span>
          {chat.unreadCount ? (
            <span className="ml-2 inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-brand-500 px-1.5 font-mono text-[10px] font-semibold text-white">
              {chat.unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}
