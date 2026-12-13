'use client';

import { create } from 'zustand';
import {
  AuthUser,
  OrgScope,
  PERMISSIONS,
  PermissionKey,
  ResolvedAuthPermissions,
  RoleSummary,
} from '@tour360/shared-contracts';

const RT_STORAGE_KEY = 'tour360_admin_refresh_token';

export function getStoredAdminRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(RT_STORAGE_KEY);
  } catch {
    return null;
  }
}

interface AdminAuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  roles: RoleSummary[];
  permissions: PermissionKey[];
  orgScope: OrgScope | null;
  hydrated: boolean;

  setSession: (params: {
    user: AuthUser;
    accessToken: string;
    refreshToken?: string;
    resolvedPermissions?: ResolvedAuthPermissions;
  }) => void;
  setResolvedPermissions: (resolved: ResolvedAuthPermissions) => void;
  setTokens: (accessToken: string, refreshToken?: string) => void;
  setHydrated: (hydrated: boolean) => void;
  clearSession: () => void;
  hasPermission: (permission: PermissionKey) => boolean;
  hasAnyPermission: (permissions: PermissionKey[]) => boolean;
  canCreateBranchContent: () => boolean;
}

export const useAuthStore = create<AdminAuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  roles: [],
  permissions: [],
  orgScope: null,
  hydrated: false,

  setSession: ({ user, accessToken, refreshToken, resolvedPermissions }) => {
    const nextRefresh = refreshToken ?? get().refreshToken;
    if (typeof window !== 'undefined' && nextRefresh) {
      try {
        window.sessionStorage.setItem(RT_STORAGE_KEY, nextRefresh);
      } catch {
        // ignore storage restrictions
      }
    }
    set({
      user,
      accessToken,
      refreshToken: nextRefresh,
      roles: resolvedPermissions?.roles ?? [],
      permissions: resolvedPermissions?.permissions ?? [],
      orgScope: resolvedPermissions?.orgScope ?? null,
      hydrated: true,
    });
  },

  setResolvedPermissions: (resolved) =>
    set({
      roles: resolved.roles,
      permissions: resolved.permissions,
      orgScope: resolved.orgScope,
    }),

  setTokens: (accessToken, refreshToken) => {
    const nextRefresh = refreshToken ?? get().refreshToken;
    if (typeof window !== 'undefined' && nextRefresh) {
      try {
        window.sessionStorage.setItem(RT_STORAGE_KEY, nextRefresh);
      } catch {
        // ignore storage restrictions
      }
    }
    set({
      accessToken,
      refreshToken: nextRefresh,
    });
  },

  setHydrated: (hydrated) => set({ hydrated }),

  clearSession: () => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(RT_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      roles: [],
      permissions: [],
      orgScope: null,
    });
  },

  hasPermission: (permission) => get().permissions.includes(permission),

  hasAnyPermission: (required) => {
    const current = get().permissions;
    return required.some((p) => current.includes(p));
  },

  canCreateBranchContent: () => {
    const { orgScope, hasAnyPermission } = get();
    if (orgScope?.ownershipType !== 'company_owned') return false;
    return hasAnyPermission([
      PERMISSIONS.DESTINATION_SUBMIT,
      PERMISSIONS.TOUR_SUBMIT,
      PERMISSIONS.PACKAGE_SUBMIT,
      PERMISSIONS.PRODUCT_SUBMIT,
    ]);
  },
}));
