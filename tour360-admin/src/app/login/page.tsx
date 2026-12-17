'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import {
  AuthUser,
  ENDPOINTS,
  LoginFormValues,
  ResolvedAuthPermissions,
  TOAST_KEYS,
  loginSchema,
} from '@tour360/shared-contracts';
import { TextInputField } from '@/components/forms/FormField';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

const DEV_STAFF_ACCOUNTS = [
  { label: 'Super Admin (Head Office)', email: 'admin@tour360.com', password: 'Tour360Admin#2026', redirectTo: '/admin' },
  { label: 'Branch Administrator (Approvals)', email: 'approver@tour360.com', password: 'Tour360Admin#2026', redirectTo: '/admin/submissions' },
  { label: 'Company Branch Manager (Agra)', email: 'branch@tour360.com', password: 'Tour360Branch#2026', redirectTo: '/branch-panel' },
  { label: 'Franchise Manager (Jaipur)', email: 'jaipur@tour360.com', password: 'Tour360Branch#2026', redirectTo: '/branch-panel' },
  { label: 'Verified Tour Guide (Agra)', email: 'guide@tour360.com', password: 'Tour360Guide#2026', redirectTo: '/branch-panel/live-console' },
];

const SHOW_DEV_QUICK_LOGIN = process.env.NODE_ENV !== 'production';

export default function StaffLoginPage() {
  const { t, getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const orgScope = useAuthStore((s) => s.orgScope);
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();

  React.useEffect(() => {
    if (!hydrated || !accessToken || !user) return;
    const dest =
      user.userType === 'guide'
        ? '/branch-panel/live-console'
        : orgScope?.level === 'branch'
          ? '/branch-panel'
          : '/admin';
    router.replace(dest);
  }, [hydrated, accessToken, user, orgScope?.level, router]);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: safeZodResolver(loginSchema),
  });

  const performLogin = async (values: LoginFormValues, redirectOverride?: string) => {
    try {
      const res = await apiClient.post<{
        user: AuthUser;
        accessToken: string;
        refreshToken: string;
        resolvedPermissions: ResolvedAuthPermissions;
      }>(ENDPOINTS.AUTH.LOGIN, { ...values, portal: 'admin' }, { skipAuth: true });

      setSession(res.data);
      pushToast({ variant: 'success', message: t(TOAST_KEYS.AUTH_LOGIN_SUCCESS) });
      const nextParam =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next')
          : null;
      const defaultRoute =
        res.data.user.userType === 'guide'
          ? '/branch-panel/live-console'
          : res.data.resolvedPermissions?.orgScope?.level === 'branch'
            ? '/branch-panel'
            : '/admin';
      const safeNext =
        nextParam &&
          nextParam.startsWith('/') &&
          !nextParam.startsWith('//') &&
          !(nextParam.startsWith('/admin') && defaultRoute.startsWith('/branch-panel'))
          ? nextParam
          : null;
      router.push(redirectOverride ?? safeNext ?? defaultRoute);
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  const applyQuickFill = (
    email: string,
    password: string,
    redirectTo: string,
    autoSubmit = false,
  ) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    if (autoSubmit) {
      void performLogin({ email, password }, redirectTo);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-text-primary">Staff &amp; Branch Portal Sign In</h1>
        <p className="mt-1 text-xs text-text-muted">
          Authenticated against the Tour360 Core API with dynamic PostgreSQL RBAC permissions.
        </p>

        <form onSubmit={handleSubmit((vals) => performLogin(vals))} className="mt-6 space-y-4">
          <TextInputField
            label="Work Email"
            type="email"
            placeholder="admin@tour360.com"
            registration={register('email')}
            error={errors.email}
            required
          />
          <TextInputField
            label="Password"
            type="password"
            placeholder="••••••••"
            registration={register('password')}
            error={errors.password}
            required
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
          >
            {isSubmitting ? t('common.loading') : t('auth.login')}
          </button>
        </form>

        {SHOW_DEV_QUICK_LOGIN && (
          <div className="mt-6 rounded-xl border border-dashed border-primary/40 bg-elevated/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Development Quick Login
            </p>
            <div className="mt-3 space-y-2.5">
              {DEV_STAFF_ACCOUNTS.map((acct) => (
                <div
                  key={acct.email}
                  className="rounded-lg border border-border bg-surface p-3 text-xs"
                >
                  <p className="font-semibold text-text-primary">{acct.label}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-text-muted">
                    {acct.email} · {acct.password}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => applyQuickFill(acct.email, acct.password, acct.redirectTo, false)}
                      className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-text-secondary hover:bg-elevated"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => applyQuickFill(acct.email, acct.password, acct.redirectTo, true)}
                      className="rounded-lg bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
                    >
                      Quick Sign In
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
