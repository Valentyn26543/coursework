import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { X, Users, User as UserIcon } from 'lucide-react';
import { usersApi } from '@/api/users.api';
import { chatsApi } from '@/api/chats.api';
import type { User } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function NewChatDialog({ open, onOpenChange }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<Pick<User, 'id' | 'username' | 'avatarUrl' | 'primaryLanguage'>>>([]);
  const [selected, setSelected] = useState<Array<Pick<User, 'id' | 'username'>>>([]);
  const [groupName, setGroupName] = useState('');
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setSelected([]);
      setGroupName('');
    }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      usersApi.search(query).then(setResults).catch(() => setResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  const createMutation = useMutation({
    mutationFn: chatsApi.create,
    onSuccess: (chat) => {
      qc.invalidateQueries({ queryKey: ['chats'] });
      onOpenChange(false);
      navigate(`/chats/${chat.id}`);
    },
  });

  const submit = () => {
    if (selected.length === 0) return;
    const type = selected.length === 1 ? 'DIRECT' : 'GROUP';
    createMutation.mutate({
      type,
      name: type === 'GROUP' ? groupName || 'New group' : undefined,
      memberIds: selected.map((s) => s.id),
    });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-md rounded-xl border border-neutral-800 bg-neutral-950 p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">New chat</h3>
          <button className="text-neutral-500 hover:text-neutral-200" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {selected.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {selected.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelected((prev) => prev.filter((p) => p.id !== s.id))}
                className="inline-flex items-center gap-1 rounded-full bg-brand-600/20 px-2 py-1 text-xs text-brand-500"
              >
                {s.username}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}

        {selected.length >= 2 && (
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group name"
            className="mb-3 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        )}

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users…"
          className="h-9 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-sm focus:border-brand-500 focus:outline-none"
          autoFocus
        />

        <div className="mt-3 max-h-64 overflow-y-auto">
          {results.map((u) => {
            const taken = selected.some((s) => s.id === u.id);
            return (
              <button
                key={u.id}
                onClick={() =>
                  setSelected((prev) =>
                    taken ? prev.filter((p) => p.id !== u.id) : [...prev, { id: u.id, username: u.username }],
                  )
                }
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-neutral-900"
              >
                <Avatar
                  name={u.username}
                  src={u.avatarUrl ?? null}
                  size="sm"
                  languageCode={u.primaryLanguage}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{u.username}</div>
                  <div className="text-xs text-neutral-500">{u.primaryLanguage}</div>
                </div>
                {taken && <span className="text-xs text-brand-500">selected</span>}
              </button>
            );
          })}
          {!query.trim() && results.length === 0 && (
            <div className="py-6 text-center text-sm text-neutral-500">
              Start typing a username or email to find users
            </div>
          )}
          {query.trim() && results.length === 0 && (
            <div className="py-6 text-center text-sm text-neutral-500">No users found</div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-xs text-neutral-500">
            {selected.length <= 1 ? (
              <span className="inline-flex items-center gap-1">
                <UserIcon className="h-3 w-3" /> Direct chat
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" /> Group chat
              </span>
            )}
          </div>
          <Button
            size="sm"
            onClick={submit}
            disabled={selected.length === 0}
            loading={createMutation.isPending}
          >
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}
