import { api } from './client';
import type { Chat, ChatType } from '@/types/api';

export interface CreateChatInput {
  type: ChatType;
  name?: string;
  memberIds: string[];
}

export const chatsApi = {
  list: () => api.get<Chat[]>('/chats').then((r) => r.data),
  get: (id: string) => api.get<Chat>(`/chats/${id}`).then((r) => r.data),
  create: (data: CreateChatInput) =>
    api.post<Chat>('/chats', data).then((r) => r.data),
  markRead: (chatId: string, lastMessageId: string) =>
    api
      .post<void>(`/chats/${chatId}/read`, { lastMessageId })
      .then(() => undefined),
  addMember: (chatId: string, userId: string) =>
    api.post(`/chats/${chatId}/members`, { userId }).then((r) => r.data),
};
