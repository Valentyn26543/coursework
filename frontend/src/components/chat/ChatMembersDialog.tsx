import { X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { usePresenceStore } from '@/store/presence.store';
import { languageLabel } from '@/lib/languages';
import { cn } from '@/lib/utils';
import type { Chat, MemberRole } from '@/types/api';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  chat: Chat | null;
}

const ROLE_ORDER: Record<MemberRole, number> = {
  OWNER: 0,
  ADMIN: 1,
  MEMBER: 2,
};

const ROLE_BADGE: Record<MemberRole, string | null> = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: null,
};

export function ChatMembersDialog({ open, onOpenChange, chat }: Props) {
  const onlineIds = usePresenceStore((s) => s.onlineUserIds);
  if (!open || !chat) return null;

  const members = [...chat.members].sort((a, b) => {
    const r = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
    if (r !== 0) return r;
    return a.user.username.localeCompare(b.user.username);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-800/70 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-neutral-50">
              {chat.name ?? 'Members'}
            </h3>
            <p className="font-mono text-[11px] text-neutral-500">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </p>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 text-neutral-500 hover:bg-neutral-900 hover:text-neutral-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {members.map((m) => {
            const online = onlineIds.has(m.userId);
            const badge = ROLE_BADGE[m.role];
            return (
              <div
                key={m.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-neutral-900/60"
              >
                <Avatar
                  name={m.user.username}
                  src={m.user.avatarUrl ?? null}
                  size="sm"
                  online={online}
                  languageCode={m.user.primaryLanguage}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-sm font-medium text-neutral-50">
                      {m.user.username}
                    </span>
                    {badge && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                          m.role === 'OWNER'
                            ? 'bg-brand-500/20 text-brand-400'
                            : 'bg-neutral-800 text-neutral-400',
                        )}
                      >
                        {badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {languageLabel(m.user.primaryLanguage)} · {online ? 'online' : 'offline'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
