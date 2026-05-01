import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Pencil, Reply, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  isMine: boolean;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
  align?: 'left' | 'right';
}

export function MessageActions({ isMine, onReply, onEdit, onDelete, align = 'left' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex items-center justify-center rounded-full p-1 transition-colors',
          'text-neutral-400 hover:bg-white/10 hover:text-neutral-100',
        )}
        aria-label="More"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div
          className={cn(
            'absolute bottom-full z-20 mb-1 min-w-[140px] overflow-hidden rounded-lg border border-neutral-700 bg-neutral-900 py-1 text-sm shadow-xl',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <MenuItem
            icon={<Reply className="h-3.5 w-3.5" />}
            label="Reply"
            onClick={() => {
              setOpen(false);
              onReply();
            }}
          />
          {isMine && (
            <>
              <MenuItem
                icon={<Pencil className="h-3.5 w-3.5" />}
                label="Edit"
                onClick={() => {
                  setOpen(false);
                  onEdit();
                }}
              />
              <MenuItem
                icon={<Trash2 className="h-3.5 w-3.5" />}
                label="Delete"
                danger
                onClick={() => {
                  setOpen(false);
                  onDelete();
                }}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors',
        danger
          ? 'text-red-400 hover:bg-red-950/40'
          : 'text-neutral-200 hover:bg-neutral-800',
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
