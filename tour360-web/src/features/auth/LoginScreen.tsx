'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { LoginFormValues, RegisterFormValues, loginSchema, registerSchema } from '@tour360/shared-contracts';
import { TextInputField } from '@/components/forms/FormField';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { loginCustomer, registerCustomer } from './auth.api';
import { DevCustomerAccount, SHOW_DEV_QUICK_LOGIN } from './auth.model';
import { DemoQuickLoginPanel } from './helpers/DemoQuickLoginPanel';

export function LoginScreen() {
  const { t } = useAppTranslation();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useToastStore((s) => s.pushToast);
  const { data: siteConfig } = usePublicSiteConfig();
  const allowRegistration = siteConfig?.features.customerAccounts ?? true;
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const activeTab = allowRegistration ? tab : 'login';

  const loginForm = useForm<LoginFormValues>({
    resolver: safeZodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: safeZodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const loginMutation = useToastMutation({
    mutationFn: loginCustomer,
    successMessage: 'Signed in. Welcome back!',
    onSuccess: (res) => {
      setSession(res.data);
      router.push('/bookings');
    },
  });

  const registerMutation = useToastMutation({
    mutationFn: registerCustomer,
    successMessage: 'Account created and signed in.',
    onSuccess: (res) => {
      setSession(res.data);
      router.push('/bookings');
    },
  });

  const handleQuickLogin = (account: DevCustomerAccount) => {
    setTab('login');
    loginForm.setValue('email', account.email);
    loginForm.setValue('password', account.password);
    pushToast({ variant: 'info', message: `Signing in as ${account.label}...` });
    loginMutation.mutate({ email: account.email, password: account.password });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-border bg-surface p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <AppIcon name="shieldCheck" size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
              Customer Portal
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
              {activeTab === 'login' ? t('nav.login') : t('auth.register')}
            </h1>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-elevated p-1.5">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              activeTab === 'login'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('auth.login')}
          </button>
          {allowRegistration ? (
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                activeTab === 'register'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {t('auth.register')}
            </button>
          ) : (
            <span className="flex items-center justify-center rounded-xl py-2 text-[11px] text-text-muted">
              Sign-ups paused
            </span>
          )}
        </div>

        {activeTab === 'login' && SHOW_DEV_QUICK_LOGIN && (
          <DemoQuickLoginPanel
            isBusy={loginMutation.isPending}
            onQuickLogin={handleQuickLogin}
          />
        )}

        {activeTab === 'login' ? (
          <form
            onSubmit={loginForm.handleSubmit((values) => loginMutation.mutate(values))}
            className="space-y-4"
          >
            <TextInputField
              label={t('auth.email')}
              type="email"
              required
              placeholder="traveler@example.com"
              registration={loginForm.register('email')}
              error={loginForm.formState.errors.email}
            />
            <TextInputField
              label={t('auth.password')}
              type="password"
              required
              placeholder="••••••••"
              registration={loginForm.register('password')}
              error={loginForm.formState.errors.password}
            />
            <AppButton
              type="submit"
              icon="arrowRight"
              loading={loginMutation.isPending}
              loadingLabel="Signing in..."
              className="w-full justify-center py-2.5 text-sm"
            >
              {t('auth.login')}
            </AppButton>
          </form>
        ) : (
          <form
            onSubmit={registerForm.handleSubmit((values) => registerMutation.mutate(values))}
            className="space-y-4"
          >
            <TextInputField
              label={t('auth.fullName')}
              required
              placeholder="Aarav Mehta"
              registration={registerForm.register('fullName')}
              error={registerForm.formState.errors.fullName}
            />
            <TextInputField
              label={t('auth.email')}
              type="email"
              required
              placeholder="traveler@example.com"
              registration={registerForm.register('email')}
              error={registerForm.formState.errors.email}
            />
            <TextInputField
              label={t('auth.password')}
              type="password"
              required
              placeholder="Minimum 8 characters"
              registration={registerForm.register('password')}
              error={registerForm.formState.errors.password}
            />
            <AppButton
              type="submit"
              icon="arrowRight"
              loading={registerMutation.isPending}
              loadingLabel="Creating account..."
              className="w-full justify-center py-2.5 text-sm"
            >
              {t('auth.register')}
            </AppButton>
          </form>
        )}
      </div>
    </div>
  );
}
