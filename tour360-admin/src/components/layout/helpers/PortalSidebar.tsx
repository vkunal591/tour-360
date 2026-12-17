'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import { isNavRouteActive, type SidebarNavItem } from './portalShell.types';

interface PortalSidebarProps {
  portalTitle: string;
  portalSubtitle: string;
  footerNote?: string;
  collapsed: boolean;
  menuFilter: string;
  pathname: string;
  currentSearch: string;
  visibleNavItems: SidebarNavItem[];
  openGroups: Record<string, boolean>;
  hasAccessToken: boolean;
  onMenuFilterChange: (value: string) => void;
  onExpandAndOpenGroup: (groupId: string) => void;
  onToggleGroup: (groupId: string) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function PortalSidebar({
  portalTitle, portalSubtitle, footerNote, collapsed, menuFilter, pathname, currentSearch,
  visibleNavItems, openGroups, hasAccessToken, onMenuFilterChange, onExpandAndOpenGroup,
  onToggleGroup, onCloseMobile, onLogout,
}: PortalSidebarProps) {
  const queryTerm = menuFilter.trim().toLowerCase();

  return (
    <div className="flex h-full select-none flex-col border-r border-white/[0.06] bg-sidebar text-slate-200">
      <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.08] px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-black/25 ring-1 ring-white/20">
          <AppIcon name="vrHeadset" size={20} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold leading-tight tracking-tight text-white">{portalTitle}</p>
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">{portalSubtitle}</p>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="border-b border-white/[0.08] px-3 py-3">
          <div className="relative">
            <AppIcon name="search" size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={menuFilter}
              onChange={(e) => onMenuFilterChange(e.target.value)}
              placeholder="Filter menu..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.06] py-2 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-400 transition focus:border-primary focus:bg-white/10 focus:outline-none"
            />
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        {visibleNavItems.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const siblingHrefs = item.children?.map((c) => c.href) ?? [];
          const isOpen = queryTerm ? true : openGroups[item.id];
          const activeDirect = isNavRouteActive(pathname, currentSearch, item.href);
          const activeChild = item.children?.some((c) => isNavRouteActive(pathname, currentSearch, c.href, siblingHrefs));
          const sectionMarker = item.sectionLabel ? (
            <p className="mb-2 mt-4 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 first:mt-0">{item.sectionLabel}</p>
          ) : null;

          if (!hasChildren && item.href) {
            return (
              <React.Fragment key={item.id}>
                {!collapsed && sectionMarker}
                <Link
                  href={item.href} title={item.label} onClick={onCloseMobile}
                  className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                    activeDirect ? 'bg-primary text-white shadow-md shadow-black/20' : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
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
              <div className={`rounded-xl transition ${isOpen ? 'bg-white/[0.04] pb-1.5' : ''}`}>
                <button
                  type="button" title={item.label}
                  onClick={() => (collapsed ? onExpandAndOpenGroup(item.id) : onToggleGroup(item.id))}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                    activeChild ? 'text-white' : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <AppIcon name={item.icon} size={17} className={`shrink-0 ${activeChild ? 'text-emerald-400' : ''}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && <AppIcon name={isOpen ? 'chevronDown' : 'chevronRight'} size={14} className="shrink-0 text-slate-400" />}
                </button>

                {!collapsed && isOpen && item.children && (
                  <div className="ml-5 mt-0.5 space-y-0.5 border-l border-white/10 pl-3 pr-2">
                    {item.children.map((child) => {
                      const childActive = isNavRouteActive(pathname, currentSearch, child.href, siblingHrefs);
                      return (
                        <Link
                          key={child.href + child.label} href={child.href} onClick={onCloseMobile}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                            childActive ? 'bg-primary/25 font-semibold text-white ring-1 ring-primary/40' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${childActive ? 'bg-emerald-400' : 'bg-white/25'}`} />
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

      <div className="border-t border-white/10 p-3">
        {!collapsed && footerNote && <p className="mb-2 truncate px-2 text-[11px] text-slate-400">{footerNote}</p>}
        <button
          type="button" onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
        >
          <AppIcon name="logOut" size={17} className="shrink-0" />
          {!collapsed && <span>{hasAccessToken ? 'Sign Out' : 'Staff Sign In'}</span>}
        </button>
      </div>
    </div>
  );
}
