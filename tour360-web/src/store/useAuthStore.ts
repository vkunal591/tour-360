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

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  roles: RoleSummary[];
  permissions: PermissionKey[];
  orgScope: OrgScope | null;
  isHydrated: boolean;
  setHydrated: (val: boolean) => void;

  setSession: (params: {
    user: AuthUser;
    accessToken: string;
    refreshToken?: string;
    resolvedPermissions?: ResolvedAuthPermissions;
  }) => void;
  setResolvedPermissions: (resolved: ResolvedAuthPermissions) => void;
  setTokens: (accessToken: string, refreshToken?: string) => void;
  clearSession: () => void;
  hasPermission: (permission: PermissionKey) => boolean;
  hasAnyPermission: (permissions: PermissionKey[]) => boolean;
  canCreateBranchContent: () => boolean;
}

/**
 * Runtime capability-based auth store.
 * Roles and permissions are dynamically loaded from GET /api/v1/me/permissions
 * (managed via /admin/roles-permissions), never hardcoded by role name.
 */
const REFRESH_STORAGE_KEY = 'tour360_web_refresh_token';

function saveRefreshToken(token: string | null | undefined) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(REFRESH_STORAGE_KEY, token);
  else window.localStorage.removeItem(REFRESH_STORAGE_KEY);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken:
    typeof window !== 'undefined' ? window.localStorage.getItem(REFRESH_STORAGE_KEY) : null,
  roles: [],
  permissions: [],
  orgScope: null,
  isHydrated: false,

  setHydrated: (val) => set({ isHydrated: val }),

  setSession: ({ user, accessToken, refreshToken, resolvedPermissions }) => {
    const nextRefresh = refreshToken ?? get().refreshToken;
    saveRefreshToken(nextRefresh);
    set({
      user,
      accessToken,
      refreshToken: nextRefresh,
      roles: resolvedPermissions?.roles ?? [],
      permissions: resolvedPermissions?.permissions ?? [],
      orgScope: resolvedPermissions?.orgScope ?? null,
      isHydrated: true,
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
    saveRefreshToken(nextRefresh);
    set({
      accessToken,
      refreshToken: nextRefresh,
    });
  },

  clearSession: () => {
    saveRefreshToken(null);
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      roles: [],
      permissions: [],
      orgScope: null,
      isHydrated: true,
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
