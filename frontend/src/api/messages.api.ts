import { api } from './client';
import type { Message, Paginated } from '@/types/api';

export const messagesApi = {
  list: (chatId: string, cursor?: string, limit = 50) =>
    api
      .get<Paginated<Message>>(`/chats/${chatId}/messages`, {
        params: { cursor, limit },
      })
      .then((r) => r.data),

  search: (chatId: string, q: string, cursor?: string, limit = 30) =>
    api
      .get<Paginated<Message>>(`/chats/${chatId}/messages/search`, {
        params: { q, cursor, limit },
      })
      .then((r) => r.data),

  send: (chatId: string, content: string, parentId?: string) =>
    api
      .post<Message>(`/chats/${chatId}/messages`, { content, parentId })
      .then((r) => r.data),

  edit: (chatId: string, id: string, content: string) =>
    api
      .patch<Message>(`/chats/${chatId}/messages/${id}`, { content })
      .then((r) => r.data),

  remove: (chatId: string, id: string) =>
    api.delete<void>(`/chats/${chatId}/messages/${id}`).then(() => undefined),
};
