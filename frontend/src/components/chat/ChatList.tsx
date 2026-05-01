import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { chatsApi } from '@/api/chats.api';
import { ChatListItem } from './ChatListItem';
import { Button } from '@/components/ui/Button';
import { NewChatDialog } from './NewChatDialog';

export function ChatList() {
  const { data, isLoading } = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi.list,
  });
  const { id: activeId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const filtered = (data ?? []).filter((c) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.members.some((m) => m.user.username.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-neutral-800/60 p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="h-9 w-full rounded-lg border border-neutral-800 bg-neutral-900/60 pr-3 pl-9 text-sm text-neutral-50 placeholder:text-neutral-500 focus:border-brand-500 focus:bg-neutral-900 focus:outline-none"
          />
        </div>
        <Button size="icon" variant="secondary" onClick={() => setOpen(true)} aria-label="New chat">
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && (
          <div className="p-6 text-sm text-neutral-500">Loading chats…</div>
        )}
        {!isLoading && filtered.length === 0 && (
          <div className="p-6 text-sm text-neutral-500">No chats yet.</div>
        )}
        {filtered.map((chat) => (
          <ChatListItem
            key={chat.id}
            chat={chat}
            active={chat.id === activeId}
            onClick={() => navigate(`/chats/${chat.id}`)}
          />
        ))}
      </div>

      <NewChatDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
