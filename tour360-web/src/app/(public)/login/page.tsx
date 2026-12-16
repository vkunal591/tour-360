'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import {
  AuthUser,
  ENDPOINTS,
  LoginFormValues,
  RegisterFormValues,
  ResolvedAuthPermissions,
  TOAST_KEYS,
  loginSchema,
  registerSchema,
} from '@tour360/shared-contracts';
import { TextInputField } from '@/components/forms/FormField';
import { AppIcon } from '@/components/ui/AppIcon';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

const DEV_CUSTOMER_ACCOUNTS = [
  { label: 'Aarav Mehta (India · INR)', email: 'customer@tour360.com', password: 'Tour360User#2026' },
  { label: 'Elena Rossi (Italy · EUR)', email: 'elena.rossi@example.com', password: 'Tour360User#2026' },
  { label: 'Kenji Tanaka (Japan · JPY)', email: 'kenji.tanaka@example.com', password: 'Tour360User#2026' },
];

const SHOW_DEV_QUICK_LOGIN =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true';

export default function LoginPage() {
  const { t, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  useEffect(() => {
    if (siteConfig?.features.customerAccounts === false) setAuthTab('login');
  }, [siteConfig?.features.customerAccounts]);

  const loginForm = useForm<LoginFormValues>({ resolver: safeZodResolver(loginSchema) });
  const registerForm = useForm<RegisterFormValues>({
    resolver: safeZodResolver(registerSchema),
    defaultValues: { preferredLanguage: 'en', preferredCurrency: 'USD' },
  });

  const onLoginSubmit = async (values: LoginFormValues) => {
    try {
      const res = await apiClient.post<{
        user: AuthUser;
        accessToken: string;
        refreshToken: string;
        resolvedPermissions: ResolvedAuthPermissions;
      }>(ENDPOINTS.AUTH.LOGIN, { ...values, portal: 'web' }, { skipAuth: true });
      setSession(res.data);
      pushToast({ variant: 'success', message: t(TOAST_KEYS.AUTH_LOGIN_SUCCESS) });
      router.push('/bookings');
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  const onRegisterSubmit = async (values: RegisterFormValues) => {
    try {
      const res = await apiClient.post<{
        user: AuthUser;
        accessToken: string;
        refreshToken: string;
        resolvedPermissions: ResolvedAuthPermissions;
      }>(ENDPOINTS.AUTH.REGISTER, values, { skipAuth: true });
      setSession(res.data);
      pushToast({ variant: 'success', message: 'Account created! Welcome to Tour360.' });
      router.push('/bookings');
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  const applyQuickFill = (email: string, password: string) => {
    setAuthTab('login');
    loginForm.setValue('email', email, { shouldValidate: true });
    loginForm.setValue('password', password, { shouldValidate: true });
    void onLoginSubmit({ email, password });
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-5xl items-center justify-center px-4 py-12 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-3xl border border-border bg-surface shadow-xl md:grid-cols-[0.95fr,1.05fr]">
        {/* Left Reference Brand Scenic Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-8 text-white md:flex">
          <img
            src="/images/hero-world-360.jpg"
            alt="Tour360 Live Global Exploration"
            className="absolute inset-0 h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-sky-950/55 to-sky-900/45" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <AppIcon name="video360" size={11} />
              Customer &amp; Explorer Account
            </span>
            <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-tight tracking-tight">
              Your Live 360° &amp; Craft Hub
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">
              Manage upcoming live tours, request custom activities with branch guides, and track
              place-linked artisan orders.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5 text-xs">
            {[
              'Join real-time 2D, 360° & WebXR sessions',
              'Coordinate multi-language guides & timezone slots',
              'Track artisan handicrafts with escrowed checkout',
            ].map((line) => (
              <div key={line} className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <AppIcon name="checkCircle" size={12} />
                </span>
                <span className="font-medium text-slate-100">{line}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sign-In & Quick-Access Form */}
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-on-primary">
              <AppIcon name="compass" size={18} />
            </span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-text-primary">
                Traveler Check-In
              </h1>
              <p className="text-xs text-text-muted">Access your bookings, orders &amp; support</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 rounded-full border border-border bg-elevated p-1 text-xs font-bold">
            {siteConfig?.features.customerAccounts && <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`rounded-full py-2 transition ${
                authTab === 'login' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              Sign In
            </button>}
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`rounded-full py-2 transition ${
                authTab === 'register'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary'
              }`}
            >
              Create Account
            </button>
          </div>

          {authTab === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="mt-6 space-y-4">
              <TextInputField
                label="Email"
                type="email"
                placeholder="customer@tour360.com"
                registration={loginForm.register('email')}
                error={loginForm.formState.errors.email}
                required
              />
              <TextInputField
                label="Password"
                type="password"
                placeholder="••••••••"
                registration={loginForm.register('password')}
                error={loginForm.formState.errors.password}
                required
              />
              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="w-full rounded-full bg-primary py-3 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:opacity-60"
              >
                {loginForm.formState.isSubmitting ? t('common.loading') : 'Sign In to Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="mt-6 space-y-4">
              <TextInputField
                label="Full Name"
                placeholder="e.g. Priya Sharma"
                registration={registerForm.register('fullName')}
                error={registerForm.formState.errors.fullName}
                required
              />
              <TextInputField
                label="Email"
                type="email"
                placeholder="you@example.com"
                registration={registerForm.register('email')}
                error={registerForm.formState.errors.email}
                required
              />
              <TextInputField
                label="Password"
                type="password"
                placeholder="Min 8 characters"
                registration={registerForm.register('password')}
                error={registerForm.formState.errors.password}
                required
              />
              <button
                type="submit"
                disabled={registerForm.formState.isSubmitting}
                className="w-full rounded-full bg-accent py-3 text-xs font-bold text-on-accent shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                {registerForm.formState.isSubmitting ? t('common.loading') : 'Create Account'}
              </button>
            </form>
          )}

          {SHOW_DEV_QUICK_LOGIN && (
            <div className="mt-6 rounded-2xl border border-dashed border-border bg-elevated/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Quick Demo Customer Login
              </p>
              <div className="mt-2.5 space-y-2">
                {DEV_CUSTOMER_ACCOUNTS.map((acct) => (
                  <div
                    key={acct.email}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-text-primary">{acct.label}</p>
                      <p className="truncate font-mono text-[10px] text-text-muted">{acct.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyQuickFill(acct.email, acct.password)}
                      className="shrink-0 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-hover"
                    >
                      Sign In
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
