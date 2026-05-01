import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { CornerDownRight, Pencil, Send, X } from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { Button } from '@/components/ui/Button';
import { useComposerStore } from '@/store/composer.store';
import { useEditMessage } from '@/hooks/useMessageMutations';
import { cn } from '@/lib/utils';

interface Props {
  chatId: string;
}

export function MessageInput({ chatId }: Props) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const mode = useComposerStore((s) => s.mode);
  const resetComposer = useComposerStore((s) => s.reset);
  const editMessage = useEditMessage(chatId);

  const isEdit = mode.kind === 'edit' && mode.chatId === chatId;
  const isReply = mode.kind === 'reply' && mode.chatId === chatId;

  // Sync textarea value with edit mode
  useEffect(() => {
    if (isEdit) {
      setValue(mode.currentContent);
      requestAnimationFrame(() => textareaRef.current?.focus());
    } else if (mode.kind === 'idle') {
      // do nothing — preserve user-typed draft
    }
  }, [isEdit, mode]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [value]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTypingRef.current) {
        getSocket()?.emit('typing:stop', { chatId });
        isTypingRef.current = false;
      }
    };
  }, [chatId]);

  const emitTyping = () => {
    if (isEdit) return;
    const socket = getSocket();
    if (!socket) return;
    if (!isTypingRef.current) {
      socket.emit('typing:start', { chatId });
      isTypingRef.current = true;
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { chatId });
      isTypingRef.current = false;
    }, 1500);
  };

  const submit = async () => {
    const content = value.trim();
    if (!content) return;

    if (isEdit) {
      try {
        await editMessage.mutateAsync({ id: mode.messageId, content });
        resetComposer(chatId);
        setValue('');
      } catch {
        // keep composer open on error
      }
      return;
    }

    const socket = getSocket();
    if (!socket) return;
    socket.emit('message:send', {
      chatId,
      content,
      ...(isReply ? { parentId: mode.messageId } : {}),
    });
    setValue('');
    if (isReply) resetComposer(chatId);
    if (isTypingRef.current) {
      socket.emit('typing:stop', { chatId });
      isTypingRef.current = false;
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && (isEdit || isReply)) {
      e.preventDefault();
      resetComposer(chatId);
      if (isEdit) setValue('');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="border-t border-neutral-800/60 bg-neutral-950">
      {(isReply || isEdit) && (
        <div
          className={cn(
            'flex items-start gap-2 border-b border-neutral-800/60 px-3 py-2 text-[12px]',
            isEdit ? 'bg-amber-500/5' : 'bg-brand-500/5',
          )}
        >
          {isEdit ? (
            <Pencil className="mt-0.5 h-3.5 w-3.5 text-amber-400" />
          ) : (
            <CornerDownRight className="mt-0.5 h-3.5 w-3.5 text-brand-400" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
              {isEdit
                ? 'editing your message'
                : `replying to ${(mode as { authorName: string }).authorName}`}
            </div>
            <div className="truncate text-neutral-300">
              {isEdit ? mode.currentContent : (mode as { preview: string }).preview}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetComposer(chatId);
              if (isEdit) setValue('');
            }}
            className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-neutral-100"
            aria-label="Cancel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-2 transition-colors focus-within:border-brand-500 focus-within:bg-neutral-900">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              emitTyping();
            }}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={isEdit ? 'Edit message…' : 'Type a message…'}
            className="min-h-[24px] flex-1 resize-none bg-transparent px-2 py-1 text-[15px] text-neutral-50 placeholder:text-neutral-500 focus:outline-none"
          />
          <Button
            size="icon"
            onClick={() => void submit()}
            disabled={!value.trim() || editMessage.isPending}
            aria-label={isEdit ? 'Save' : 'Send'}
          >
            {isEdit ? <Pencil className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
