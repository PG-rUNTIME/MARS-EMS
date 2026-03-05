// Auth service — real API implementation
// Backend: POST /api/v1/auth/login

import type { User } from '@/app/contexts/RoleContext';
import { apiPost } from './api';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const response = await apiPost<LoginResponse>('/auth/login', request);

  // Persist session
  localStorage.setItem(TOKEN_KEY, response.token);
  localStorage.setItem(USER_KEY, JSON.stringify(response.user));

  return response;
}

export async function logout(): Promise<void> {
  // TODO: Replace with real API call to invalidate token
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredSession(): { user: User; token: string } | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const userJson = localStorage.getItem(USER_KEY);

  if (token && userJson) {
    try {
      const user = JSON.parse(userJson) as User;
      return { user, token };
    } catch {
      // Corrupted session data
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }
  return null;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
