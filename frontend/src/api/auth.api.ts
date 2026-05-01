import { api } from './client';
import type { AuthResponse } from '@/types/api';

export interface RegisterInput {
  email: string;
  username: string;
  password: string;
  primaryLanguage?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authApi = {
  register: (data: RegisterInput) =>
    api.post<AuthResponse>('/auth/register', data).then((r) => r.data),
  login: (data: LoginInput) =>
    api.post<AuthResponse>('/auth/login', data).then((r) => r.data),
  refresh: () =>
    api.post<{ accessToken: string }>('/auth/refresh').then((r) => r.data),
  logout: () => api.post<void>('/auth/logout').then(() => undefined),
};
