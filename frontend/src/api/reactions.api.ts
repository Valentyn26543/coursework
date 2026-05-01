import { api } from './client';
import type { ReactionGroup } from '@/types/api';

interface ReactionsResponse {
  messageId: string;
  reactions: ReactionGroup[];
}

export const reactionsApi = {
  add: (messageId: string, emoji: string) =>
    api
      .post<ReactionsResponse>(`/messages/${messageId}/reactions`, { emoji })
      .then((r) => r.data),

  remove: (messageId: string, emoji: string) =>
    api
      .delete<ReactionsResponse>(`/messages/${messageId}/reactions`, {
        data: { emoji },
      })
      .then((r) => r.data),
};
