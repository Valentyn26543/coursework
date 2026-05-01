import { useMutation, useQueryClient } from '@tanstack/react-query';
import { translationsApi } from '@/api/translations.api';
import type {
  FeedbackRating,
  Message,
  Paginated,
  Translation,
} from '@/types/api';

export function useTranslate(chatId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, target }: { messageId: string; target?: string }) =>
      translationsApi.translate(messageId, target),
    onSuccess: (result) => {
      if (!chatId) return;
      qc.setQueryData<{ pages: Paginated<Message>[]; pageParams: unknown[] }>(
        ['messages', chatId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((m) => {
                if (m.id !== result.messageId) return m;
                const existingIdx = m.translations.findIndex(
                  (t) => t.targetLanguage === result.targetLanguage,
                );
                const next: Translation = {
                  id: result.translationId ?? `virtual-${result.messageId}-${result.targetLanguage}`,
                  messageId: result.messageId,
                  targetLanguage: result.targetLanguage,
                  translatedContent: result.translatedContent,
                  provider: 'libre',
                  createdAt: new Date().toISOString(),
                  upvotes: result.upvotes,
                  downvotes: result.downvotes,
                  myRating: result.myRating,
                };
                const translations = [...m.translations];
                if (existingIdx >= 0) translations[existingIdx] = next;
                else translations.push(next);
                return { ...m, translations };
              }),
            })),
          };
        },
      );
    },
  });
}

export function useTranslationFeedback(chatId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      translationId,
      rating,
    }: {
      translationId: string;
      rating: FeedbackRating | null;
    }) => translationsApi.setFeedback(translationId, rating),
    onSuccess: (result) => {
      if (!chatId) return;
      qc.setQueryData<{ pages: Paginated<Message>[]; pageParams: unknown[] }>(
        ['messages', chatId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((m) => {
                if (m.id !== result.messageId) return m;
                return {
                  ...m,
                  translations: m.translations.map((t) =>
                    t.id === result.translationId
                      ? {
                          ...t,
                          upvotes: result.upvotes,
                          downvotes: result.downvotes,
                          myRating: result.myRating,
                        }
                      : t,
                  ),
                };
              }),
            })),
          };
        },
      );
    },
  });
}
