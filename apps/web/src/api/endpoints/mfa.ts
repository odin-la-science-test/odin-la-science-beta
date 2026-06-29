import api from '../http';

export interface MfaSetupResponse {
  secret: string;
  qrCodeUrl: string;
  otpauthUrl: string;
}

export interface MfaEnableResponse {
  recoveryCodes: string[];
}

export interface MfaRecoveryCodesResponse {
  remaining: number;
}

export const mfaApi = {
  setup: () => api.post<MfaSetupResponse>('/auth/mfa/setup'),

  enable: (token: string) => api.post<MfaEnableResponse>('/auth/mfa/enable', { token }),

  getRecoveryCodes: () => api.get<MfaRecoveryCodesResponse>('/auth/mfa/recovery-codes'),

  regenerateCodes: (token: string) =>
    api.post<MfaEnableResponse>('/auth/mfa/recovery-codes/regenerate', { token }),

  disable: (currentPassword: string, token: string) =>
    api.delete('/auth/mfa', { data: { currentPassword, token } }),
};
