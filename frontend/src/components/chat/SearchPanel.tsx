import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { messagesApi } from '@/api/messages.api';
import { Avatar } from '@/components/ui/Avatar';
import { cn, formatTime } from '@/lib/utils';

interface Props {
  chatId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (messageId: string) => void;
}

export function SearchPanel({ chatId, open, onClose, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    setQuery('');
    setDebounced('');
  }, [open]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isFetching } = useQuery({
    queryKey: ['messages-search', chatId, debounced],
    enabled: open && debounced.length >= 2,
    queryFn: () => messagesApi.search(chatId, debounced),
    staleTime: 30_000,
  });

  if (!open) return null;

  const results = data?.items ?? [];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-neutral-950">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-neutral-800/60 px-4">
        <Search className="h-4 w-4 text-neutral-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search in this chat…"
          className="flex-1 bg-transparent text-[15px] text-neutral-50 placeholder:text-neutral-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-neutral-100"
          aria-label="Close search"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {debounced.length < 2 ? (
          <div className="p-6 text-center text-sm text-neutral-500">
            Type at least 2 characters to search
          </div>
        ) : isFetching ? (
          <div className="p-6 text-center text-sm text-neutral-500">Searching…</div>
        ) : results.length === 0 ? (
          <div className="p-6 text-center text-sm text-neutral-500">
            No matches for &quot;{debounced}&quot;
          </div>
        ) : (
          <ul className="divide-y divide-neutral-900">
            {results.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(m.id);
                    onClose();
                  }}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors',
                    'hover:bg-neutral-900/60',
                  )}
                >
                  <Avatar
                    name={m.sender?.username ?? '?'}
                    src={m.sender?.avatarUrl ?? null}
                    size="sm"
                    languageCode={m.sourceLanguage}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-[13px] font-medium text-neutral-200">
                        {m.sender?.username ?? 'unknown'}
                      </span>
                      <span className="font-mono text-[10px] text-neutral-500">
                        {formatTime(m.createdAt)}
                      </span>
                    </div>
                    <div className="truncate text-[14px] text-neutral-300">
                      <Highlight text={m.content} query={debounced} />
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const i = lower.indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-brand-500/30 text-neutral-50">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  );
}
