import { useQuery } from '@tanstack/react-query';
import { usePresenceStore } from '@/store/presence.store';
import { chatsApi } from '@/api/chats.api';
import { useAuthStore } from '@/store/auth.store';

interface Props {
  chatId: string;
}

export function TypingIndicator({ chatId }: Props) {
  const typing = usePresenceStore((s) => s.typingByChat.get(chatId));
  const me = useAuthStore((s) => s.user);
  const { data: chat } = useQuery({
    queryKey: ['chat', chatId],
    queryFn: () => chatsApi.get(chatId),
  });

  if (!typing || typing.size === 0) return null;
  const ids = Array.from(typing).filter((id) => id !== me?.id);
  if (ids.length === 0) return null;

  const names = ids
    .map((id) => chat?.members.find((m) => m.userId === id)?.user.username ?? 'Someone')
    .slice(0, 3);

  const label =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
        ? `${names.join(' and ')} are typing`
        : `${names[0]} and ${names.length - 1} others are typing`;

  return (
    <div className="px-4 pb-1 text-xs text-neutral-500">
      {label}
      <span className="ml-1 inline-flex gap-0.5">
        <span className="animate-bounce">.</span>
        <span className="animate-bounce [animation-delay:150ms]">.</span>
        <span className="animate-bounce [animation-delay:300ms]">.</span>
      </span>
    </div>
  );
}
