import { api } from './client';
import type { User } from '@/types/api';

export interface UpdateProfileInput {
  username?: string;
  primaryLanguage?: string;
  avatarUrl?: string;
}

export const usersApi = {
  me: () => api.get<User>('/users/me').then((r) => r.data),
  update: (data: UpdateProfileInput) =>
    api.patch<User>('/users/me', data).then((r) => r.data),
  search: (query: string) =>
    api
      .get<Pick<User, 'id' | 'username' | 'primaryLanguage' | 'avatarUrl'>[]>(
        '/users/search',
        { params: { q: query } },
      )
      .then((r) => r.data),
};
