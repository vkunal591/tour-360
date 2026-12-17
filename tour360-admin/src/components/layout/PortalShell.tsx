'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS, PERMISSIONS, PermissionKey } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { PortalCommandPalette } from './helpers/PortalCommandPalette';
import { PortalSidebar } from './helpers/PortalSidebar';
import { PortalTopbar } from './helpers/PortalTopbar';
import {
  PORTAL_PAGE_TITLES,
  isNavRouteActive,
  type NotificationRow,
  type PortalShellProps,
  type SidebarChildItem,
  type SidebarNavItem,
} from './helpers/portalShell.types';

export type { SidebarChildItem, SidebarNavItem };

function SearchParamsObserver({ onChange }: { onChange: (val: string) => void }) {
  const searchParams = useSearchParams();
  const str = searchParams.toString();
  useEffect(() => { onChange(str); }, [str, onChange]);
  return null;
}

export function PortalShell({ portalTitle, portalSubtitle, welcomeText, navItems, footerNote, children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const roles = useAuthStore((s) => s.roles);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const hasAnyPermission = useAuthStore((s) => s.hasAnyPermission);
  const clearSession = useAuthStore((s) => s.clearSession);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuFilter, setMenuFilter] = useState('');
  const [currentSearch, setCurrentSearch] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { data: notifications = [] } = useQuery({
    queryKey: ['me', 'notifications'],
    enabled: Boolean(accessToken),
    refetchInterval: 30_000,
    queryFn: async () => (await apiClient.get<NotificationRow[]>(ENDPOINTS.ME.NOTIFICATIONS)).data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiClient.patch(ENDPOINTS.ME.NOTIFICATION_READ(id), {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] }),
    onError: () => pushToast({ variant: 'error', message: 'Could not mark notification as read.' }),
  });

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of navItems) {
      initial[item.id] = Boolean(item.defaultOpen || item.children?.some((c) => pathname.startsWith(c.href.split('?')[0])));
    }
    return initial;
  });

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const item of navItems) {
        if (!item.children?.length) continue;
        const siblingHrefs = item.children.map((c) => c.href);
        if (item.children.some((c) => isNavRouteActive(pathname, currentSearch, c.href, siblingHrefs)) && !next[item.id]) {
          next[item.id] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [pathname, currentSearch, navItems]);

  const handleLogout = async () => {
    if (!accessToken && !refreshToken) {
      router.push('/login');
      return;
    }
    try {
      await apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken: refreshToken ?? undefined, portal: 'admin' }, { skipAuth: true });
    } catch { /* best effort */ } finally {
      clearSession();
      queryClient.clear();
      router.push('/login');
    }
  };

  const isItemAllowed = (perm?: PermissionKey, perms?: PermissionKey[]) => {
    if (!perm && (!perms || perms.length === 0)) return true;
    if (!accessToken) return false;
    if (perms && perms.length > 0) return hasAnyPermission(perms);
    return perm ? hasPermission(perm) : true;
  };

  const queryTerm = menuFilter.trim().toLowerCase();
  const visibleNavItems = navItems
    .filter((item) => isItemAllowed(item.permission, item.permissions))
    .map((item) => {
      const allowedChildren = item.children?.filter((c) => isItemAllowed(c.permission, c.permissions));
      if (!queryTerm) return { ...item, children: allowedChildren };
      const parentMatches = item.label.toLowerCase().includes(queryTerm);
      return { ...item, children: parentMatches ? allowedChildren : allowedChildren?.filter((c) => c.label.toLowerCase().includes(queryTerm)) };
    })
    .filter((item) => (item.children ? item.children.length > 0 : Boolean(item.href) && (!queryTerm || item.label.toLowerCase().includes(queryTerm))));

  const displayName = user?.fullName ?? 'Tour360 Operator';
  const roleLabel = roles[0]?.name ?? (accessToken ? 'Staff Member' : 'Signing In');
  const pageTitle = PORTAL_PAGE_TITLES[pathname] ?? welcomeText;
  const initials = displayName.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  const portalKind = pathname.startsWith('/branch-panel') ? 'branch' : 'admin';

  const sidebar = (
    <PortalSidebar
      portalTitle={portalTitle} portalSubtitle={portalSubtitle} footerNote={footerNote} collapsed={collapsed}
      menuFilter={menuFilter} pathname={pathname} currentSearch={currentSearch} visibleNavItems={visibleNavItems}
      openGroups={openGroups} hasAccessToken={Boolean(accessToken)} onMenuFilterChange={setMenuFilter}
      onExpandAndOpenGroup={(id) => { setCollapsed(false); setOpenGroups((p) => ({ ...p, [id]: true })); }}
      onToggleGroup={(id) => setOpenGroups((p) => ({ ...p, [id]: !p[id] }))}
      onCloseMobile={() => setMobileOpen(false)} onLogout={handleLogout}
    />
  );

  return (
    <div data-portal={portalKind} className="flex min-h-screen bg-canvas text-text-primary">
      <Suspense fallback={null}><SearchParamsObserver onChange={setCurrentSearch} /></Suspense>
      <aside className={`hidden shrink-0 transition-all duration-200 lg:block ${collapsed ? 'w-[74px]' : 'w-64'}`}>
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopbar
          portalKind={portalKind} portalLabel={portalSubtitle} pageTitle={pageTitle} displayName={displayName} roleLabel={roleLabel} initials={initials}
          hasAccessToken={Boolean(accessToken)} canManageSettings={hasPermission(PERMISSIONS.SETTINGS_MANAGE)}
          notifications={notifications}
          onToggleNav={() => (typeof window !== 'undefined' && window.innerWidth < 1024 ? setMobileOpen((v) => !v) : setCollapsed((v) => !v))}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onMarkNotificationRead={(id) => markReadMutation.mutate(id)} onLogout={handleLogout}
        />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-7 lg:p-8">{children}</main>
      </div>
      <PortalCommandPalette open={paletteOpen} navItems={visibleNavItems} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
