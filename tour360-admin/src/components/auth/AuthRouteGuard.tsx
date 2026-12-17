'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PermissionKey } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { useAuthStore } from '@/store/useAuthStore';

interface AuthRouteGuardProps {
  portal: 'admin' | 'branch';
  routePermissions?: Record<string, PermissionKey[]>;
  children: React.ReactNode;
}

export function AuthRouteGuard({
  portal,
  routePermissions = {},
  children,
}: AuthRouteGuardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const orgScope = useAuthStore((s) => s.orgScope);
  const hasAnyPermission = useAuthStore((s) => s.hasAnyPermission);

  useEffect(() => {
    if (hydrated && !accessToken) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${next}`);
    }
  }, [hydrated, accessToken, pathname, router]);

  if (!hydrated || !accessToken) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl border border-border bg-surface px-6 py-5 text-center shadow-xs">
          <p className="text-sm font-semibold text-text-primary">
            {hydrated ? 'Redirecting to Portal Sign In...' : 'Restoring staff session...'}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Verifying JWT access token and dynamic PostgreSQL RBAC permissions.
          </p>
        </div>
      </div>
    );
  }

  // Block branch-scoped staff and guides from Head Office /admin routes
  if (
    portal === 'admin' &&
    (user?.userType === 'guide' || orgScope?.level === 'branch')
  ) {
    const targetHome =
      user?.userType === 'guide' ? '/branch-panel/live-console' : '/branch-panel';
    return (
      <div className="mx-auto my-12 max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-warning">
          <AppIcon name="shieldCheck" size={24} />
        </div>
        <h2 className="mt-3 text-base font-bold text-text-primary">
          Head Office Scope Required
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Your account is scoped to an operating branch. Use the Branch Operations Portal to manage local tours, guides, and fulfilment.
        </p>
        <button
          type="button"
          onClick={() => router.push(targetHome)}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Open My Workspace
        </button>
      </div>
    );
  }

  // Enforce company_owned branch ownership on content submissions
  if (
    portal === 'branch' &&
    pathname.startsWith('/branch-panel/submissions') &&
    orgScope?.ownershipType !== 'company_owned'
  ) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-warning">
          <AppIcon name="shieldCheck" size={24} />
        </div>
        <h2 className="mt-3 text-base font-bold text-text-primary">Company-Owned Branch Required</h2>
        <p className="mt-1 text-xs text-text-muted">
          Catalog content submissions are restricted to company-owned operating branches.
        </p>
        <button
          type="button"
          onClick={() => router.push('/branch-panel')}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Route-level permission check
  const matchedPrefix = Object.keys(routePermissions)
    .sort((a, b) => b.length - a.length)
    .find((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  const requiredPerms = matchedPrefix ? routePermissions[matchedPrefix] : undefined;
  if (requiredPerms && requiredPerms.length > 0 && !hasAnyPermission(requiredPerms)) {
    const homeHref =
      user?.userType === 'guide'
        ? '/branch-panel/live-console'
        : orgScope?.level === 'branch'
          ? '/branch-panel'
          : '/admin';
    return (
      <div className="mx-auto my-12 max-w-md rounded-2xl border border-danger/30 bg-surface p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <AppIcon name="xCircle" size={24} />
        </div>
        <h2 className="mt-3 text-base font-bold text-text-primary">Access Restricted (403)</h2>
        <p className="mt-1 text-xs text-text-muted">
          Required permission:{' '}
          <span className="font-mono text-text-primary">{requiredPerms.join(' or ')}</span>
        </p>
        <button
          type="button"
          onClick={() => router.push(homeHref)}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
