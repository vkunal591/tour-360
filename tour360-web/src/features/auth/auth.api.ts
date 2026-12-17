import {
  AuthUser,
  ENDPOINTS,
  LoginFormValues,
  RegisterFormValues,
  ResolvedAuthPermissions,
} from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';

export interface AuthSessionPayload {
  user: AuthUser;
  accessToken: string;
  refreshToken?: string;
  resolvedPermissions?: ResolvedAuthPermissions;
}

export async function loginCustomer(values: LoginFormValues) {
  return apiClient.post<AuthSessionPayload>(
    ENDPOINTS.AUTH.LOGIN,
    { ...values, portal: 'web' },
    { skipAuth: true },
  );
}

export async function registerCustomer(values: RegisterFormValues) {
  return apiClient.post<AuthSessionPayload>(
    ENDPOINTS.AUTH.REGISTER,
    values,
    { skipAuth: true },
  );
}
