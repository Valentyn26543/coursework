import { api } from './client';
import type { FeedbackRating, FeedbackResult, TranslateResult } from '@/types/api';

export const translationsApi = {
  translate: (messageId: string, targetLanguage?: string) =>
    api
      .post<TranslateResult>(`/messages/${messageId}/translate`, {
        targetLanguage,
      })
      .then((r) => r.data),

  setFeedback: (translationId: string, rating: FeedbackRating | null) =>
    api
      .post<FeedbackResult>(`/translations/${translationId}/feedback`, {
        rating,
      })
      .then((r) => r.data),
};
