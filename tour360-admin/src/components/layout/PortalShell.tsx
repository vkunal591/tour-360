'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS, PERMISSIONS, PermissionKey } from '@tour360/shared-contracts';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  readAtUtc: string | null;
  createdAtUtc: string;
}

function SearchParamsObserver({ onChange }: { onChange: (val: string) => void }) {
  const searchParams = useSearchParams();
  const str = searchParams.toString();
  useEffect(() => {
    onChange(str);
  }, [str, onChange]);
  return null;
}

export interface SidebarChildItem {
  label: string;
  href: string;
  permission?: PermissionKey;
}

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: AdminIconName;
  sectionLabel?: string;
  href?: string;
  permission?: PermissionKey;
  defaultOpen?: boolean;
  children?: SidebarChildItem[];
}

interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  welcomeText: string;
  navItems: SidebarNavItem[];
  footerNote?: string;
  children: React.ReactNode;
}

export function PortalShell({
  portalTitle,
  portalSubtitle,
  welcomeText,
  navItems,
  footerNote,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const roles = useAuthStore((s) => s.roles);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuFilter, setMenuFilter] = useState('');
  const [currentSearch, setCurrentSearch] = useState('');

  const { data: notifications = [] } = useQuery({
    queryKey: ['me', 'notifications'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<NotificationRow[]>('/api/v1/me/notifications')).data,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(`/api/v1/me/notifications/${id}/read`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.readAtUtc).length;

  const isRouteActive = (href?: string, siblingHrefs?: string[]) => {
    if (!href) return false;
    const [cleanHref, hrefQuery] = href.split('?');
    if (cleanHref === '/admin' || cleanHref === '/branch-panel') {
      return pathname === cleanHref;
    }
    const baseMatches = pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
    if (!baseMatches) return false;

    const currentParams = new URLSearchParams(currentSearch);
    if (hrefQuery) {
      const targetParams = new URLSearchParams(hrefQuery);
      for (const [k, v] of targetParams.entries()) {
        if (currentParams.get(k) !== v) return false;
      }
      return true;
    }

    if (siblingHrefs && siblingHrefs.length > 0) {
      const siblingWithQueryMatches = siblingHrefs.some((sib) => {
        if (!sib.includes('?') || sib.split('?')[0] !== cleanHref) return false;
        const sibParams = new URLSearchParams(sib.split('?')[1]);
        for (const [k, v] of sibParams.entries()) {
          if (currentParams.get(k) !== v) return false;
        }
        return true;
      });
      if (siblingWithQueryMatches) return false;
    }
    return true;
  };

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of navItems) {
      const matchesChild = item.children?.some((c) => pathname.startsWith(c.href.split('?')[0]));
      initial[item.id] = Boolean(item.defaultOpen || matchesChild);
    }
    return initial;
  });

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const item of navItems) {
        if (!item.children || item.children.length === 0) continue;
        const siblingHrefs = item.children.map((c) => c.href);
        if (item.children.some((c) => isRouteActive(c.href, siblingHrefs)) && !next[item.id]) {
          next[item.id] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, currentSearch]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    try {
      await apiClient.post(
        ENDPOINTS.AUTH.LOGOUT,
        { refreshToken: refreshToken ?? undefined, portal: 'admin' },
        { skipAuth: true },
      );
    } catch {
      // best effort revocation
    } finally {
      clearSession();
      router.push('/login');
    }
  };

  // Enforce permission hiding only when signed in with resolved RBAC permissions
  const isItemAllowed = (perm?: PermissionKey) => {
    if (!perm || !accessToken) return true;
    return hasPermission(perm);
  };

  const queryTerm = menuFilter.trim().toLowerCase();
  const visibleNavItems = navItems
    .filter((item) => isItemAllowed(item.permission))
    .map((item) => {
      const allowedChildren = item.children?.filter((c) => isItemAllowed(c.permission));
      if (!queryTerm) {
        return { ...item, children: allowedChildren };
      }
      const parentMatches = item.label.toLowerCase().includes(queryTerm);
      const filteredChildren = parentMatches
        ? allowedChildren
        : allowedChildren?.filter((c) => c.label.toLowerCase().includes(queryTerm));
      return { ...item, children: filteredChildren };
    })
    .filter((item) => {
      if (item.children) {
        return item.children.length > 0;
      }
      return Boolean(item.href) && (!queryTerm || item.label.toLowerCase().includes(queryTerm));
    });

  const displayName = user?.fullName ?? 'Tour360 Operator';
  const roleLabel = roles[0]?.name ?? (accessToken ? 'Staff Member' : 'Preview Session');
  const pageTitle = ({
    '/admin': 'Dashboard',
    '/admin/customers': 'Customers',
    '/admin/bookings': 'Bookings Desk',
    '/admin/marketplace': 'Marketplace & Orders',
    '/admin/destinations': 'Destinations & Tours',
    '/admin/site-navigation': 'Site Management',
    '/admin/site-settings': 'Site Settings',
    '/admin/cms': 'CMS & Promotions',
    '/admin/reports': 'Reports & Audit',
    '/admin/settings': 'Platform Settings',
  } as Record<string, string>)[pathname] ?? welcomeText;
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex h-full select-none flex-col bg-sidebar text-slate-200">
      {/* Brand Lockup */}
      <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.08] px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-blue-600/30">
          <AppIcon name="vrHeadset" size={20} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold leading-tight tracking-tight text-white">{portalTitle}</p>
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-blue-300">{portalSubtitle}</p>
          </div>
        )}
      </div>

      {/* Quick Sidebar Search */}
      {!collapsed && (
        <div className="border-b border-white/[0.08] px-3 py-3">
          <div className="relative">
            <AppIcon
              name="search"
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={menuFilter}
              onChange={(e) => setMenuFilter(e.target.value)}
              placeholder="Filter menu..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] py-2 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-400 transition focus:border-blue-400 focus:bg-white/10 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Navigation Tree */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        {visibleNavItems.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const siblingHrefs = item.children?.map((c) => c.href) ?? [];
          const isOpen = queryTerm ? true : openGroups[item.id];
          const activeDirect = isRouteActive(item.href);
          const activeChild = item.children?.some((c) => isRouteActive(c.href, siblingHrefs));

          const sectionMarker = item.sectionLabel ? (
            <p className="mb-2 mt-4 px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 first:mt-0">
              {item.sectionLabel}
            </p>
          ) : null;

          if (!hasChildren && item.href) {
            return (
              <React.Fragment key={item.id}>
                {!collapsed && sectionMarker}
                <Link
                  href={item.href}
                  title={item.label}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${
                    activeDirect
                      ? 'bg-[#1677FF] text-white shadow-sm shadow-blue-600/30'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <AppIcon name={item.icon} size={17} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              </React.Fragment>
            );
          }

          return (
            <React.Fragment key={item.id}>
            {!collapsed && sectionMarker}
            <div
              className={`rounded-lg transition ${isOpen ? 'bg-white/[0.06] pb-1.5' : ''}`}
            >
              <button
                type="button"
                title={item.label}
                onClick={() => {
                  if (collapsed) {
                    setCollapsed(false);
                    setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
                  } else {
                    toggleGroup(item.id);
                  }
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${
                  activeChild ? 'text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <AppIcon name={item.icon} size={17} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && (
                  <AppIcon
                    name={isOpen ? 'chevronDown' : 'chevronRight'}
                    size={14}
                    className="shrink-0 text-slate-400"
                  />
                )}
              </button>

              {!collapsed && isOpen && item.children && (
                <div className="mt-0.5 space-y-0.5 pl-4 pr-2">
                  {item.children.map((child) => {
                    const childActive = isRouteActive(child.href, siblingHrefs);
                    return (
                      <Link
                        key={child.href + child.label}
                        href={child.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition ${
                          childActive
                            ? 'bg-[#1677FF]/25 text-blue-300'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <AppIcon name="chevronRight" size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Bottom Footer + Logout */}
      <div className="border-t border-white/10 p-3">
        {!collapsed && footerNote && (
          <p className="mb-2 truncate px-2 text-[11px] text-slate-400">{footerNote}</p>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
        >
          <AppIcon name="logOut" size={17} className="shrink-0" />
          {!collapsed && <span>{accessToken ? 'Sign Out' : 'Staff Sign In'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-text-primary">
      <Suspense fallback={null}>
        <SearchParamsObserver onChange={setCurrentSearch} />
      </Suspense>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-border/80 bg-surface/95 px-4 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileOpen((v) => !v);
                } else {
                  setCollapsed((v) => !v);
                }
              }}
              aria-label="Toggle navigation"
              className="rounded-lg p-2 text-text-secondary transition hover:bg-elevated hover:text-text-primary"
            >
              <AppIcon name="menu" size={19} />
            </button>
            <p className="truncate text-[15px] font-bold tracking-tight text-text-primary sm:text-base">
              {pageTitle}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeSwitcher />
            <CurrencySwitcher />
            <LanguageSwitcher />

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-lg border border-border bg-surface p-2 text-text-secondary transition hover:bg-elevated"
              >
                <AppIcon name="bell" size={17} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-surface p-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-text-primary">Notifications</p>
                    <span className="text-[11px] text-text-muted">{unreadCount} unread</span>
                  </div>
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto text-xs">
                    {notifications.length === 0 ? (
                      <p className="rounded-lg bg-elevated/60 p-3 text-center text-text-muted">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.readAtUtc) markReadMutation.mutate(n.id);
                          }}
                          className={`block w-full rounded-lg p-2.5 text-left transition ${
                            n.readAtUtc
                              ? 'bg-elevated/40 text-text-muted'
                              : 'bg-primary/10 text-text-primary hover:bg-primary/15'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-text-secondary">{n.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1 text-left transition hover:border-border hover:bg-elevated"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                  {initials || 'T3'}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-tight text-text-primary">
                    {displayName}
                  </p>
                  <p className="text-[11px] leading-tight text-text-muted">{roleLabel}</p>
                </div>
                <AppIcon name="chevronDown" size={14} className="hidden text-text-muted sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
                  {hasPermission(PERMISSIONS.SETTINGS_MANAGE) && (
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-text-secondary hover:bg-elevated"
                    >
                      <AppIcon name="settings" size={14} />
                      <span>Platform Settings</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-danger hover:bg-danger-bg"
                  >
                    <AppIcon name="logOut" size={14} />
                    <span>{accessToken ? 'Sign Out' : 'Go to Sign In'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
