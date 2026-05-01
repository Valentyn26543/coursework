import { useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { TranslateButton } from './TranslateButton';
import { ReactionPicker } from './ReactionPicker';
import { MessageActions } from './MessageActions';
import { ReadReceipt } from './ReadReceipt';
import { SpeakButton } from './SpeakButton';
import { cn, formatTime } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useComposerStore } from '@/store/composer.store';
import { languageAccent, languageLabel } from '@/lib/languages';
import { useReactions } from '@/hooks/useReactions';
import { useDeleteMessage } from '@/hooks/useMessageMutations';
import { useTranslationFeedback } from '@/hooks/useTranslate';
import type { Chat, Message, Translation } from '@/types/api';

interface Props {
  message: Message;
  grouped?: boolean;
  chatId: string;
  chat: Chat | null;
  onJumpToMessage?: (messageId: string) => void;
}

export function MessageItem({ message, grouped, chatId, chat, onJumpToMessage }: Props) {
  const me = useAuthStore((s) => s.user);
  const isMine = message.senderId === me?.id;
  const target = me?.primaryLanguage;
  const existingTranslation = target
    ? message.translations.find((t) => t.targetLanguage === target)
    : null;
  const [showTranslation, setShowTranslation] = useState(false);
  const setReply = useComposerStore((s) => s.setReply);
  const setEdit = useComposerStore((s) => s.setEdit);
  const reactions = useReactions(chatId);
  const deleteMutation = useDeleteMessage(chatId);

  const isDeleted = !!message.deletedAt;
  const accent = languageAccent(message.sourceLanguage);
  const translationVisible = showTranslation && existingTranslation;

  const otherMembers = chat
    ? chat.members.filter((m) => m.userId !== message.senderId)
    : [];
  const readByOthers = otherMembers.filter((m) => message.readBy.includes(m.userId)).length;
  const deliveredToOthers = otherMembers.filter((m) =>
    message.deliveredTo.includes(m.userId),
  ).length;

  const receiptStatus: 'sent' | 'delivered' | 'read' =
    otherMembers.length === 0
      ? 'sent'
      : readByOthers > 0
        ? 'read'
        : deliveredToOthers > 0
          ? 'delivered'
          : 'sent';

  return (
    <div
      className={cn(
        'flex items-end gap-2 animate-fade-in-up',
        isMine ? 'justify-end' : 'justify-start',
        grouped ? 'mt-0.5' : 'mt-3',
      )}
      data-message-id={message.id}
    >
      {!isMine && (
        <div className="w-8 shrink-0">
          {!grouped && !isDeleted && (
            <Avatar
              name={message.sender?.username ?? '?'}
              src={message.sender?.avatarUrl ?? null}
              size="sm"
              languageCode={message.sourceLanguage}
            />
          )}
        </div>
      )}

      <div className={cn('group flex max-w-[75%] flex-col', isMine ? 'items-end' : 'items-start')}>
        {!grouped && !isMine && !isDeleted && (
          <span className="mb-0.5 ml-3 font-display text-[13px] font-medium text-neutral-300">
            {message.sender?.username}
          </span>
        )}

        <div
          className={cn(
            'relative rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed shadow-sm',
            isDeleted
              ? 'border border-dashed border-neutral-700 bg-neutral-900/40 italic text-neutral-500'
              : isMine
                ? 'bg-brand-600 text-neutral-50 rounded-br-md'
                : 'bg-neutral-800/90 text-neutral-100 rounded-bl-md border-l-[3px]',
          )}
          style={!isMine && !isDeleted ? { borderLeftColor: accent } : undefined}
        >
          {message.parent && !isDeleted && (
            <ReplyPreview parent={message.parent} onClick={onJumpToMessage} />
          )}

          {isDeleted ? (
            <div>This message was deleted</div>
          ) : (
            <div className="whitespace-pre-wrap break-words">{message.content}</div>
          )}

          {translationVisible && (
            <TranslationBlock
              translation={existingTranslation!}
              chatId={chatId}
              sourceLanguage={message.sourceLanguage}
            />
          )}

          {!isDeleted && (
            <div
              className={cn(
                'mt-1.5 flex items-center gap-2 font-mono text-[10.5px]',
                isMine ? 'text-neutral-50/70' : 'text-neutral-400',
              )}
            >
              <span>{formatTime(message.createdAt)}</span>
              {message.editedAt && <span className="opacity-60">edited</span>}
              <SpeakButton
                speakKey={`msg-${message.id}-src`}
                text={message.content}
                languageCode={message.sourceLanguage}
              />
              {me && message.sourceLanguage !== me.primaryLanguage && (
                <TranslateButton
                  messageId={message.id}
                  chatId={chatId}
                  targetLanguage={me.primaryLanguage}
                  hasTranslation={!!existingTranslation}
                  showing={showTranslation}
                  onToggle={() => setShowTranslation((v) => !v)}
                />
              )}
              {isMine && otherMembers.length > 0 && (
                <ReadReceipt
                  status={receiptStatus}
                  groupSummary={
                    chat?.type === 'GROUP'
                      ? {
                          delivered: deliveredToOthers,
                          read: readByOthers,
                          others: otherMembers.length,
                        }
                      : undefined
                  }
                />
              )}
            </div>
          )}
        </div>

        {!isDeleted && message.reactions.length > 0 && (
          <div className={cn('mt-1 flex flex-wrap gap-1', isMine ? 'justify-end' : 'justify-start')}>
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() =>
                  r.mine
                    ? reactions.remove.mutate({ messageId: message.id, emoji: r.emoji })
                    : reactions.add.mutate({ messageId: message.id, emoji: r.emoji })
                }
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[12px] transition-colors',
                  r.mine
                    ? 'border-brand-500/60 bg-brand-500/15 text-brand-100'
                    : 'border-neutral-700 bg-neutral-900/60 text-neutral-200 hover:border-neutral-600',
                )}
                title={r.mine ? 'Remove your reaction' : 'Add your reaction'}
              >
                <span className="text-[13px] leading-none">{r.emoji}</span>
                <span className="font-mono text-[10.5px]">{r.count}</span>
              </button>
            ))}
          </div>
        )}

        {!isDeleted && (
          <div
            className={cn(
              'mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100',
              isMine ? 'justify-end' : 'justify-start',
            )}
          >
            <ReactionPicker
              align={isMine ? 'right' : 'left'}
              onPick={(emoji) => {
                const existing = message.reactions.find((r) => r.emoji === emoji);
                if (existing?.mine) {
                  reactions.remove.mutate({ messageId: message.id, emoji });
                } else {
                  reactions.add.mutate({ messageId: message.id, emoji });
                }
              }}
            />
            <MessageActions
              align={isMine ? 'right' : 'left'}
              isMine={isMine}
              onReply={() =>
                setReply({
                  chatId,
                  messageId: message.id,
                  preview: message.content.slice(0, 140),
                  authorName: message.sender?.username ?? 'unknown',
                })
              }
              onEdit={() =>
                setEdit({
                  chatId,
                  messageId: message.id,
                  currentContent: message.content,
                })
              }
              onDelete={() => {
                if (window.confirm('Delete this message?')) {
                  deleteMutation.mutate(message.id);
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function ReplyPreview({
  parent,
  onClick,
}: {
  parent: NonNullable<Message['parent']>;
  onClick?: (id: string) => void;
}) {
  const isDeleted = !!parent.deletedAt;
  return (
    <button
      type="button"
      onClick={() => onClick?.(parent.id)}
      className={cn(
        'mb-2 block w-full rounded-md border-l-2 border-white/40 bg-white/10 px-2 py-1 text-left text-[12px] transition-colors',
        'hover:bg-white/15',
      )}
    >
      <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">
        ↪ {parent.sender?.username ?? 'unknown'}
      </div>
      <div className={cn('truncate', isDeleted && 'italic opacity-60')}>
        {isDeleted ? 'deleted message' : parent.content}
      </div>
    </button>
  );
}

function TranslationBlock({
  translation,
  chatId,
  sourceLanguage,
}: {
  translation: Translation;
  chatId: string;
  sourceLanguage: string;
}) {
  const feedback = useTranslationFeedback(chatId);
  const isVirtual = translation.id.startsWith('virtual-');
  const myRating = translation.myRating;

  const cast = (rating: 'UP' | 'DOWN') => {
    if (isVirtual) return;
    feedback.mutate({
      translationId: translation.id,
      rating: myRating === rating ? null : rating,
    });
  };

  return (
    <div className="mt-2 border-t border-white/10 pt-2">
      <div className="mb-0.5 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] opacity-70">
        <span>translated from {languageLabel(sourceLanguage)}</span>
        <div className="flex items-center gap-1">
          <SpeakButton
            speakKey={`msg-${translation.messageId}-tx`}
            text={translation.translatedContent}
            languageCode={translation.targetLanguage}
          />
          {!isVirtual && (
            <>
              <button
                type="button"
                onClick={() => cast('UP')}
                disabled={feedback.isPending}
                className={cn(
                  'inline-flex items-center gap-0.5 rounded px-1 py-0.5 transition-colors',
                  myRating === 'UP'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'hover:bg-white/10',
                )}
                title="Translation looks good"
              >
                <ThumbsUp className="h-2.5 w-2.5" />
                <span>{translation.upvotes}</span>
              </button>
              <button
                type="button"
                onClick={() => cast('DOWN')}
                disabled={feedback.isPending}
                className={cn(
                  'inline-flex items-center gap-0.5 rounded px-1 py-0.5 transition-colors',
                  myRating === 'DOWN'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'hover:bg-white/10',
                )}
                title="Translation seems wrong"
              >
                <ThumbsDown className="h-2.5 w-2.5" />
                <span>{translation.downvotes}</span>
              </button>
            </>
          )}
        </div>
      </div>
      <div className="whitespace-pre-wrap break-words font-display text-[15px] italic">
        {translation.translatedContent}
      </div>
    </div>
  );
}
