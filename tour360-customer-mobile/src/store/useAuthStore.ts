import { create } from 'zustand';
import {
  AuthUser,
  PermissionKey,
  ResolvedAuthPermissions,
} from '@tour360/shared-contracts';

interface MobileAuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: PermissionKey[];
  setSession: (params: {
    user: AuthUser;
    accessToken: string;
    refreshToken?: string;
    resolved?: ResolvedAuthPermissions;
  }) => void;
  setTokens: (accessToken: string, refreshToken?: string) => void;
  clearSession: () => void;
}

export const useAuthStore = create<MobileAuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  permissions: [],
  setSession: ({ user, accessToken, refreshToken, resolved }) =>
    set({
      user,
      accessToken,
      refreshToken: refreshToken ?? get().refreshToken,
      permissions: resolved?.permissions ?? [],
    }),
  setTokens: (accessToken, refreshToken) =>
    set((s) => ({
      accessToken,
      refreshToken: refreshToken ?? s.refreshToken,
    })),
  clearSession: () =>
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      permissions: [],
    }),
}));
