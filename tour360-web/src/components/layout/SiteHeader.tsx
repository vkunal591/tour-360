'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { apiClient } from '@/lib/api';
import { isPublicHrefEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { HeaderNavGroup, SiteHeaderDesktopNav } from './helpers/SiteHeaderDesktopNav';
import { SiteHeaderMobileMenu } from './helpers/SiteHeaderMobileMenu';
import { CustomerNotif, SiteHeaderNotifications } from './helpers/SiteHeaderNotifications';

export function SiteHeader({ heroOverlay = false }: { heroOverlay?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: siteConfig } = usePublicSiteConfig();
  const navGroups: HeaderNavGroup[] = (siteConfig?.headerGroups ?? [])
    .map((group) => ({
      ...group,
      key: group.id,
      children: group.links.filter((link) => isPublicHrefEnabled(siteConfig?.features, link.href)),
    }))
    .filter((group) => group.children.length > 0);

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
    mutationFn: (id: string) => apiClient.patch(ENDPOINTS.ME.NOTIFICATION_READ(id), {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] }),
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
          ? `fixed inset-x-0 z-40 transition-all duration-300 ${isTransparentHeroBar ? 'top-5 px-6 sm:px-10' : 'top-0 border-b border-border bg-surface/95 px-4 shadow-sm backdrop-blur-md sm:px-6'}`
          : 'sticky top-0 z-40 border-b border-border bg-surface/95 px-4 shadow-sm backdrop-blur-md sm:px-6'
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 py-2.5">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm">
            <AppIcon name="compass" size={18} />
          </span>
          <div className="leading-tight">
            <span className={`block font-display text-lg font-extrabold uppercase tracking-tight ${isTransparentHeroBar ? 'text-white drop-shadow-sm' : 'text-text-primary'}`}>Tour360</span>
            <span className={`hidden text-[10px] font-semibold uppercase tracking-wider sm:block ${isTransparentHeroBar ? 'text-white/85' : 'text-text-muted'}`}>Global Virtual Tourism</span>
          </div>
        </Link>

        <SiteHeaderDesktopNav navGroups={navGroups} pathname={pathname} openMenu={openMenu} isTransparentHeroBar={isTransparentHeroBar} onSetOpenMenu={setOpenMenu} />

        <div className="flex items-center gap-1.5">
          <div className="hidden items-center gap-1 md:flex"><LanguageSwitcher /><CurrencySwitcher /></div>
          <ThemeSwitcher />

          {accessToken && (
            <SiteHeaderNotifications notifications={notifications} unreadCount={unreadCount} open={notifOpen} onToggle={() => setNotifOpen((v) => !v)} onMarkRead={(id) => markReadMutation.mutate(id)} />
          )}

          {siteConfig?.features.marketplace && siteConfig.features.productSales && (
            <Link href="/orders?tab=cart" className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary" aria-label="Shopping Bag">
              <AppIcon name="shoppingCart" size={14} />
              {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">{cartCount}</span>}
            </Link>
          )}

          {user ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Link href="/bookings" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs font-semibold text-text-primary transition hover:border-primary">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">{user.fullName.charAt(0).toUpperCase()}</span>
                <span className="max-w-[90px] truncate">{user.fullName}</span>
              </Link>
              <button type="button" onClick={() => { clearSession(); router.push('/'); }} aria-label="Sign out" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-muted transition hover:border-danger/40 hover:text-danger">
                <AppIcon name="logOut" size={14} />
              </button>
            </div>
          ) : (
            <Link href="/login" className="hidden h-9 items-center gap-2 rounded-full bg-accent py-1 pl-3.5 pr-1 text-xs font-bold text-on-accent shadow-sm transition hover:opacity-90 sm:inline-flex">
              <span>Sign In</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-on-primary"><AppIcon name="arrowRight" size={12} /></span>
            </Link>
          )}

          <button type="button" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle navigation menu" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-primary lg:hidden">
            <AppIcon name={mobileOpen ? 'x' : 'menu'} size={16} />
          </button>
        </div>
      </div>

      {mobileOpen && <SiteHeaderMobileMenu user={user} navGroups={navGroups} mobileAccordion={mobileAccordion} onToggleAccordion={setMobileAccordion} />}
    </header>
  );
}
