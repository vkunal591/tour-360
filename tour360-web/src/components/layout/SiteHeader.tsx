'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ENDPOINTS,
  type PublicSiteNavGroup,
} from '@tour360/shared-contracts';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { apiClient } from '@/lib/api';
import { isPublicHrefEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';

function toHeaderGroup(group: PublicSiteNavGroup) {
  return { ...group, key: group.id, children: group.links };
}

interface CustomerNotif {
  id: string;
  title: string;
  body: string;
  readAtUtc: string | null;
  createdAtUtc: string;
}

export function SiteHeader({ heroOverlay = false }: { heroOverlay?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: siteConfig } = usePublicSiteConfig();
  const navGroups = (siteConfig?.headerGroups ?? [])
    .map((group) => ({
      ...toHeaderGroup(group),
      children: group.links.filter((link) => {
        return isPublicHrefEnabled(siteConfig?.features, link.href);
      }),
    }))
    .filter((group) => {
      return group.children.length > 0;
    });
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.qty, 0));

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>('destinations');
  const [notifOpen, setNotifOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const isTransparentHeroBar = heroOverlay && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { data: notifications = [] } = useQuery({
    queryKey: ['me', 'notifications'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CustomerNotif[]>(ENDPOINTS.ME.NOTIFICATIONS)).data,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(ENDPOINTS.ME.NOTIFICATION_READ(id), {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.readAtUtc).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  return (
    <header
      ref={headerRef}
      className={
        heroOverlay
          ? `fixed inset-x-0 z-40 transition-all duration-300 ${
              isTransparentHeroBar
                ? 'top-5 px-6 sm:px-10'
                : 'top-0 border-b border-border bg-surface/95 px-4 shadow-sm backdrop-blur-md sm:px-6'
            }`
          : 'sticky top-0 z-40 border-b border-border bg-surface/95 px-4 shadow-sm backdrop-blur-md sm:px-6'
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 py-2.5">
        {/* Left Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm">
            <AppIcon name="compass" size={18} />
          </span>
          <div className="leading-tight">
            <span
              className={`block font-display text-lg font-extrabold uppercase tracking-tight ${
                isTransparentHeroBar ? 'text-white drop-shadow-sm' : 'text-text-primary'
              }`}
            >
              Tour360
            </span>
            <span
              className={`hidden text-[10px] font-semibold uppercase tracking-wider sm:block ${
                isTransparentHeroBar ? 'text-white/85' : 'text-text-muted'
              }`}
            >
              Global Virtual Tourism
            </span>
          </div>
        </Link>

        {/* Center Reference Floating Pill Navbar with Parent + Child Menus */}
        <nav
          aria-label="Primary navigation"
          className={`hidden items-center gap-1 rounded-full p-1 transition lg:flex ${
            isTransparentHeroBar
              ? 'border border-white/35 bg-white/20 backdrop-blur-md'
              : 'border border-border bg-elevated/85'
          }`}
        >
          {navGroups.map((grp) => {
            const isActive =
              pathname === grp.href.split('?')[0] ||
              grp.children.some((c) => pathname === c.href.split('?')[0]);
            const isOpen = openMenu === grp.key;
            return (
              <div
                key={grp.key}
                className="relative"
                onMouseEnter={() => setOpenMenu(grp.key)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : grp.key)}
                  aria-expanded={isOpen}
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isTransparentHeroBar
                      ? isOpen
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-white hover:bg-white/20'
                      : isActive || isOpen
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                  }`}
                >
                  <span>{grp.label}</span>
                  <AppIcon
                    name="chevronDown"
                    size={12}
                    className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full z-50 w-76 pt-2">
                    <div className="w-72 rounded-2xl border border-border bg-surface p-2 text-text-primary shadow-2xl">
                      {grp.children.map((child) => (
                        <Link
                          key={child.id}
                          href={child.href}
                          className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-primary-soft"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                            {child.icon && <AppIcon name={child.icon as WebIconName} size={14} />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-text-primary">{child.label}</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-text-muted">
                              {child.description}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <div className="hidden items-center gap-1 md:flex">
            <LanguageSwitcher />
            <CurrencySwitcher />
          </div>
          <ThemeSwitcher />

          {accessToken && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
              >
                <AppIcon name="bell" size={14} />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-border bg-surface p-3.5 text-text-primary shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-text-primary">Notifications</span>
                    <span className="text-[11px] text-text-muted">{unreadCount} unread</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-muted">
                      All caught up on your tours &amp; orders.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.readAtUtc) markReadMutation.mutate(n.id);
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                            n.readAtUtc
                              ? 'border-border bg-elevated/40 text-text-muted'
                              : 'border-primary/30 bg-primary-soft text-text-primary'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-[11px] opacity-90">{n.body}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {siteConfig?.features.marketplace && siteConfig.features.productSales && <Link
            href="/orders?tab=cart"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
            aria-label="Shopping Bag"
          >
            <AppIcon name="shoppingCart" size={14} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
                {cartCount}
              </span>
            )}
          </Link>}

          {user ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Link
                href="/bookings"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs font-semibold text-text-primary transition hover:border-primary"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
                  {user.fullName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[90px] truncate">{user.fullName}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearSession();
                  router.push('/');
                }}
                aria-label="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-muted transition hover:border-danger/40 hover:text-danger"
              >
                <AppIcon name="logOut" size={14} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden h-9 items-center gap-2 rounded-full bg-accent py-1 pl-3.5 pr-1 text-xs font-bold text-on-accent shadow-sm transition hover:opacity-90 sm:inline-flex"
            >
              <span>Sign In</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-on-primary">
                <AppIcon name="arrowRight" size={12} />
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-primary lg:hidden"
          >
            <AppIcon name={mobileOpen ? 'x' : 'menu'} size={16} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-border bg-surface px-4 py-4 shadow-2xl lg:hidden">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <CurrencySwitcher />
            {user ? (
              <Link
                href="/bookings"
                className="ml-auto rounded-full border border-border bg-elevated px-3 py-1 text-xs font-semibold text-text-primary"
              >
                {user.fullName}
              </Link>
            ) : (
              <Link
                href="/login"
                className="ml-auto rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary"
              >
                Sign In
              </Link>
            )}
          </div>

          <div className="space-y-2">
            {navGroups.map((grp) => {
              const expanded = mobileAccordion === grp.key;
              return (
                <div key={grp.key} className="overflow-hidden rounded-xl border border-border">
                  <button
                    type="button"
                    onClick={() => setMobileAccordion(expanded ? null : grp.key)}
                    className="flex w-full items-center justify-between bg-elevated px-3.5 py-2.5 text-left text-xs font-bold text-text-primary"
                  >
                    <span>{grp.label}</span>
                    <AppIcon
                      name="chevronDown"
                      size={14}
                      className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <div className="divide-y divide-border bg-surface">
                      {grp.children.map((child) => (
                        <Link
                          key={child.id}
                          href={child.href}
                          className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-text-secondary hover:bg-primary-soft"
                        >
                          {child.icon && <AppIcon name={child.icon as WebIconName} size={14} className="text-primary" />}
                          <span className="font-semibold text-text-primary">{child.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
