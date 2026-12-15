import { api } from './client';
import type { AuthResponse, User } from '../types';

export function login(email: string, password: string) {
  return api.post<AuthResponse>('/api/login', { email, password });
}

export function logout() {
  return api.post<{ message: string }>('/api/logout', {});
}

export function me() {
  return api.get<{ data: User }>('/api/me').then((r) => r.data);
}
