import type { User } from '@/stores/auth-store';

import api from '../http';

export interface LoginCredentials {
  email: string;
  password: string;
  mfaCode?: string;
  recoveryCode?: string;
}

export interface MfaRequiredResponse {
  mfaRequired: true;
  message: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  expiresIn: number;
}

export interface TokenResponse {
  expiresIn: number;
}

export interface SessionDTO {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  lastActiveAt: string;
  createdAt: string;
  current: boolean;
}

export interface SessionLimitResponse {
  message: string;
  activeSessions: SessionDTO[];
  maxSessions: number;
}

export interface RevokeSessionRequest {
  email: string;
  password: string;
  sessionId: string;
}

export const authApi = {
  login: (credentials: LoginCredentials) =>
    api.post<AuthResponse>('/auth/login', credentials, { skipAuthRedirect: true }),

  register: (userData: RegisterData) =>
    api.post<AuthResponse>('/auth/register', userData, { skipAuthRedirect: true }),

  guest: () => api.post<AuthResponse>('/auth/guest', null, { skipAuthRedirect: true }),

  refreshToken: () => api.post<TokenResponse>('/auth/refresh', null, { skipAuthRedirect: true }),

  logout: () => api.post('/auth/logout'),

  revokeSessionPublic: (data: RevokeSessionRequest) =>
    api.post('/auth/revoke-session', data, { skipAuthRedirect: true }),

  getSessions: () => api.get<{ data: SessionDTO[]; meta: unknown }>('/sessions'),

  revokeSession: (sessionId: string) => api.delete(`/sessions/${sessionId}`),

  revokeAllOtherSessions: () => api.delete('/sessions'),

  me: () => api.get<User>('/users/me', { skipAuthRedirect: true }),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }, { skipAuthRedirect: true }),

  resetPassword: (token: string, newPassword: string) =>
    api.post('/auth/reset-password', { token, newPassword }, { skipAuthRedirect: true }),

  verifyEmail: (token: string) =>
    api.get('/auth/verify-email', { params: { token }, skipAuthRedirect: true }),

  resendVerification: (email: string) =>
    api.post('/auth/resend-verification', { email }, { skipAuthRedirect: true }),
};
