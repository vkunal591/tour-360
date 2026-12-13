'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { getProductVisual } from '@/lib/visuals';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

export interface LinkedProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams?: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; slug?: string; name: string };
}

interface BranchInventoryEntry {
  branchId: string;
  variantId: string;
  availableQty: number;
  fulfilmentCountries: string[];
  branch?: { id: string; name: string; branchCode: string; ownershipType: string };
}

interface ProductDetailResponse extends LinkedProductItem {
  branchInventory?: BranchInventoryEntry[];
}

interface NormalizedVariant {
  id: string;
  label: string;
  unitPriceMinor: number;
}

function normalizeVariants(
  variantsJson: unknown[] | undefined,
  basePriceMinor: number,
): NormalizedVariant[] {
  if (!Array.isArray(variantsJson) || variantsJson.length === 0) {
    return [{ id: 'default', label: 'Standard Artisan Edition', unitPriceMinor: Number(basePriceMinor) }];
  }

  const mapped: NormalizedVariant[] = [];
  for (let i = 0; i < variantsJson.length; i += 1) {
    const raw = variantsJson[i];
    if (typeof raw === 'string' && raw.trim()) {
      mapped.push({ id: raw.trim(), label: raw.trim(), unitPriceMinor: Number(basePriceMinor) });
    } else if (raw && typeof raw === 'object') {
      const rec = raw as Record<string, unknown>;
      const id = String(rec.id ?? rec.variantId ?? rec.sku ?? rec.code ?? `var-${i + 1}`);
      const label = String(rec.label ?? rec.name ?? rec.title ?? id);
      const priceOverride =
        typeof rec.priceMinor === 'number'
          ? rec.priceMinor
          : typeof rec.priceDeltaMinor === 'number'
            ? Number(basePriceMinor) + rec.priceDeltaMinor
            : Number(basePriceMinor);
      mapped.push({ id, label, unitPriceMinor: priceOverride });
    }
  }

  return mapped.length > 0
    ? mapped
    : [{ id: 'default', label: 'Standard Artisan Edition', unitPriceMinor: Number(basePriceMinor) }];
}

interface PlaceLinkedProductsDrawerProps {
  open: boolean;
  onClose: () => void;
  placeTitle: string;
  placeLocation: string;
  products: LinkedProductItem[];
  productSalesEnabled: boolean;
  onInspectProduct: (product: LinkedProductItem) => void;
}

export function PlaceLinkedProductsDrawer({
  open,
  onClose,
  placeTitle,
  placeLocation,
  products,
  productSalesEnabled,
  onInspectProduct,
}: PlaceLinkedProductsDrawerProps) {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items]);
  const pushToast = useToastStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'stock_desc'>('featured');
  const [page, setPage] = useState(1);
  const [showAllUnpaginated, setShowAllUnpaginated] = useState(false);

  const asideRef = useRef<HTMLElement>(null);

  // Reset filters whenever drawer opens or place changes so stale filters never hide items
  useEffect(() => {
    if (!open) return;
    setSearchQuery('');
    setCategoryFilter('all');
    setSortBy('featured');
    setPage(1);
    setShowAllUnpaginated(false);
  }, [open, placeTitle]);

  // Body scroll lock, Escape close, & Tab focus trap while Drawer is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    window.requestAnimationFrame(() => {
      asideRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && asideRef.current) {
        const focusables = Array.from(
          asideRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          asideRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === asideRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [open, onClose]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
  );

  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
    }
    return map;
  }, [items]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catOk = categoryFilter === 'all' || p.category === categoryFilter;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && textOk;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.basePriceMinor) - Number(a.basePriceMinor));
    }
    if (sortBy === 'stock_desc') {
      return [...list].sort((a, b) => (b.totalAvailableQty ?? 0) - (a.totalAvailableQty ?? 0));
    }
    return list;
  }, [products, categoryFilter, searchQuery, sortBy]);

  // 2x4 Grid shows 8 products per page; List Mode shows 5 products per page (unlimited catalog!)
  const pageSize = viewMode === 'grid' ? 8 : 5;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleProducts = showAllUnpaginated
    ? filteredProducts
    : filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const quickAdd = async (p: LinkedProductItem) => {
    if (!productSalesEnabled) return;
    const available = typeof p.totalAvailableQty === 'number' ? p.totalAvailableQty : null;
    const inBag = qtyByProduct.get(p.id) ?? 0;

    if (available !== null && available <= 0) {
      pushToast({ variant: 'warning', message: `${p.title} is currently out of stock.` });
      return;
    }
    if (available !== null && inBag >= available) {
      pushToast({
        variant: 'warning',
        message: `Maximum available stock (${available}) of ${p.title} is already in your bag.`,
      });
      return;
    }

    if (accessToken) {
      try {
        await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, {
          productId: p.id,
          variantId: 'default',
          qty: 1,
        });
      } catch (error) {
        pushToast({ variant: 'error', message: getErrorMessage(error) });
        return;
      }
    }
    addItem({
      productId: p.id,
      variantId: 'default',
      title: p.title,
      qty: 1,
      unitPriceMinor: Number(p.basePriceMinor),
      currency: p.baseCurrency,
    });
    pushToast({ variant: 'success', message: `${p.title} added to your shopping bag.` });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[55] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Slide-Over Unlimited Drawer */}
          <motion.aside
            ref={asideRef}
            tabIndex={-1}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            aria-label={`Place-linked products for ${placeTitle}`}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-border bg-canvas shadow-2xl outline-none"
          >
            {/* Header & Controls */}
            <div className="space-y-3.5 border-b border-border bg-surface px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                    <AppIcon name="mapPin" size={10} />
                    {placeLocation}
                  </span>
                  <h2 className="mt-1 truncate text-lg font-extrabold tracking-tight text-text-primary sm:text-xl">
                    {placeTitle} — Linked Products ({products.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close linked products drawer"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-elevated text-text-secondary transition hover:border-primary/40 hover:text-primary"
                >
                  <AppIcon name="x" size={16} />
                </button>
              </div>

              {/* Search + Sort + View Mode Switcher (2x4 Grid <-> 5-Row List) */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[170px] flex-1">
                  <AppIcon
                    name="search"
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search crafts, SKU, materials..."
                    className="w-full rounded-xl border border-border bg-elevated/60 py-2 pl-9 pr-3 text-xs text-text-primary outline-none focus:border-primary"
                  />
                </div>

                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as typeof sortBy);
                    setPage(1);
                  }}
                  className="rounded-xl border border-border bg-elevated/60 px-2.5 py-2 text-xs font-semibold text-text-primary outline-none focus:border-primary"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low → High</option>
                  <option value="price_desc">Price: High → Low</option>
                  <option value="stock_desc">Highest Stock</option>
                </select>

                <div
                  role="group"
                  aria-label="Switch product view mode"
                  className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('grid');
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                      viewMode === 'grid'
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <AppIcon name="layoutGrid" size={13} />
                    <span>Grid 2×4</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('list');
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                      viewMode === 'list'
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <AppIcon name="list" size={13} />
                    <span>List (5)</span>
                  </button>
                </div>
              </div>

              {/* Category Filter Chips */}
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      categoryFilter === 'all'
                        ? 'bg-primary text-on-primary'
                        : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    All ({products.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat);
                        setPage(1);
                      }}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase transition ${
                        categoryFilter === cat
                          ? 'bg-primary text-on-primary'
                          : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {cat.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Unlimited Catalog Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-border bg-surface p-8 text-center">
                  <p className="text-sm font-bold text-text-primary">No matching products found</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Clear your search or category filter to view all destination crafts.
                  </p>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {visibleProducts.map((p) => {
                    const stockKnown = typeof p.totalAvailableQty === 'number';
                    const outOfStock = stockKnown && (p.totalAvailableQty ?? 0) <= 0;
                    const inBag = qtyByProduct.get(p.id) ?? 0;

                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onInspectProduct(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onInspectProduct(p);
                          }
                        }}
                        className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                      >
                        <div>
                          <div className="relative h-36 overflow-hidden rounded-xl bg-elevated">
                            <img
                              src={getProductVisual(`${p.sku} ${p.title}`)}
                              alt={p.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                            <span className="absolute left-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-bold uppercase text-primary shadow-sm">
                              {p.category.replace(/_/g, ' ')}
                            </span>
                            {inBag > 0 && (
                              <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                                In Bag ({inBag})
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] text-text-muted">{p.sku}</span>
                            <span
                              className={`text-[10px] font-semibold ${
                                outOfStock
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {outOfStock
                                ? 'Out of stock'
                                : stockKnown
                                  ? `${p.totalAvailableQty} ready`
                                  : 'Available'}
                            </span>
                          </div>
                          <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-text-primary group-hover:text-primary">
                            {p.title}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-text-secondary">
                            {p.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                          <span className="font-mono text-sm font-extrabold text-primary tabular-nums">
                            {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-text-muted group-hover:text-primary">
                              Details →
                            </span>
                            {productSalesEnabled && <button
                              type="button"
                              disabled={outOfStock}
                              onClick={(e) => {
                                e.stopPropagation();
                                void quickAdd(p);
                              }}
                              className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {outOfStock ? 'Sold Out' : '+ Bag'}
                            </button>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleProducts.map((p) => {
                    const stockKnown = typeof p.totalAvailableQty === 'number';
                    const outOfStock = stockKnown && (p.totalAvailableQty ?? 0) <= 0;
                    const inBag = qtyByProduct.get(p.id) ?? 0;

                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onInspectProduct(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onInspectProduct(p);
                          }
                        }}
                        className="group flex cursor-pointer flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition hover:border-primary/50 hover:shadow-md sm:flex-row sm:items-center"
                      >
                        <img
                          src={getProductVisual(`${p.sku} ${p.title}`)}
                          alt={p.title}
                          className="h-24 w-full shrink-0 rounded-xl border border-border object-cover sm:h-20 sm:w-20"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                              {p.category.replace(/_/g, ' ')}
                            </span>
                            <span className="font-mono text-[10px] text-text-muted">{p.sku}</span>
                            {p.weightGrams && (
                              <span className="text-[10px] text-text-muted">· {p.weightGrams}g</span>
                            )}
                            {inBag > 0 && (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                In Bag ({inBag})
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-extrabold text-text-primary group-hover:text-primary">
                            {p.title}
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
                            {p.description}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <span className="font-mono text-sm font-extrabold text-primary tabular-nums">
                            {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] font-semibold text-text-primary">
                              View
                            </span>
                            {productSalesEnabled && <button
                              type="button"
                              disabled={outOfStock}
                              onClick={(e) => {
                                e.stopPropagation();
                                void quickAdd(p);
                              }}
                              className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {outOfStock ? 'Sold Out' : '+ Bag'}
                            </button>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination Controls (2x4 Grid = 8/page or List = 5/page + Unlimited Show All option) */}
              {filteredProducts.length > pageSize && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-elevated/60 px-4 py-2.5 text-xs">
                  <span className="text-text-muted">
                    Showing{' '}
                    <strong className="font-mono text-text-primary">
                      {showAllUnpaginated
                        ? `1–${filteredProducts.length}`
                        : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filteredProducts.length)}`}
                    </strong>{' '}
                    of{' '}
                    <strong className="font-mono text-text-primary">
                      {filteredProducts.length}
                    </strong>{' '}
                    products
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllUnpaginated((v) => !v);
                        setPage(1);
                      }}
                      className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-bold text-primary hover:border-primary"
                    >
                      {showAllUnpaginated ? `Paginate (${pageSize})` : 'Show All'}
                    </button>

                    {!showAllUnpaginated && (
                      <>
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          aria-label="Previous page"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"
                        >
                          <AppIcon name="chevronLeft" size={13} />
                        </button>
                        <span className="px-1 font-mono font-bold text-text-primary">
                          {safePage}/{totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          aria-label="Next page"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"
                        >
                          <AppIcon name="chevronRight" size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Checkout Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
              {productSalesEnabled ? (
                <>
                  <span className="text-xs font-semibold text-text-secondary">
                    Shopping Bag: <strong className="text-text-primary">{cartCount} item(s)</strong>
                  </span>
                  <Link
                    href="/orders?tab=cart"
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-bold text-on-accent transition hover:opacity-90"
                  >
                    <AppIcon name="shoppingCart" size={13} />
                    <span>Go to Bag &amp; Checkout →</span>
                  </Link>
                </>
              ) : null}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ProductDetailDialog({
  product,
  placeFallbackName,
  productSalesEnabled,
  onClose,
}: {
  product: LinkedProductItem | null;
  placeFallbackName?: string;
  productSalesEnabled: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const [qty, setQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState('default');

  const { data: liveDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['product-detail-dialog', product?.id],
    enabled: Boolean(product?.id),
    queryFn: async () =>
      (
        await apiClient.get<ProductDetailResponse>(
          ENDPOINTS.MARKETPLACE.PRODUCT_DETAIL(product!.id),
          { skipAuth: true },
        )
      ).data,
  });

  const resolvedProduct = liveDetail ?? product;

  const variants = useMemo(
    () =>
      normalizeVariants(
        resolvedProduct?.variantsJson,
        resolvedProduct?.basePriceMinor ?? 0,
      ),
    [resolvedProduct?.variantsJson, resolvedProduct?.basePriceMinor],
  );

  useEffect(() => {
    setQty(1);
    setSelectedVariantId(variants[0]?.id ?? 'default');
  }, [product?.id, variants]);

  if (!product || !resolvedProduct) return null;

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const branchRows = liveDetail?.branchInventory ?? [];
  const matchingBranchRows = branchRows.filter((b) => b.variantId === activeVariant.id);
  const activeBranchRows = matchingBranchRows.length > 0 ? matchingBranchRows : branchRows;

  const available =
    activeBranchRows.length > 0
      ? activeBranchRows.reduce((sum, b) => sum + b.availableQty, 0)
      : resolvedProduct.totalAvailableQty ?? 0;

  const inBagForProduct = items
    .filter((i) => i.productId === product.id)
    .reduce((sum, i) => sum + i.qty, 0);

  const originName =
    resolvedProduct.destination?.name ?? placeFallbackName ?? 'Verified Artisan Guild';
  const outOfStock = !detailLoading && available <= 0;

  const commitAdd = async (goCheckout: boolean) => {
    if (!productSalesEnabled) return;
    if (available <= 0) {
      pushToast({ variant: 'warning', message: `${resolvedProduct.title} is currently out of stock.` });
      return;
    }

    if (accessToken) {
      try {
        await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, {
          productId: resolvedProduct.id,
          variantId: activeVariant.id,
          qty,
        });
      } catch (error) {
        pushToast({ variant: 'error', message: getErrorMessage(error) });
        return;
      }
    }
    addItem({
      productId: resolvedProduct.id,
      variantId: activeVariant.id,
      title:
        variants.length > 1
          ? `${resolvedProduct.title} (${activeVariant.label})`
          : resolvedProduct.title,
      qty,
      unitPriceMinor: activeVariant.unitPriceMinor,
      currency: resolvedProduct.baseCurrency,
    });
    pushToast({
      variant: 'success',
      message: `${qty}× ${resolvedProduct.title} added to your shopping bag.`,
    });
    if (goCheckout) {
      onClose();
      router.push('/orders?tab=cart');
    }
  };

  return (
    <ResponsiveDialog
      open={Boolean(product)}
      onClose={onClose}
      title={resolvedProduct.title}
      subtitle={`SKU ${resolvedProduct.sku} · Linked to ${originName}`}
      size="lg"
      zIndexClass="z-[65]"
      footer={
        <>
          {productSalesEnabled && <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-bold text-text-secondary hover:text-text-primary"
          >
            Close
          </button>}
          {productSalesEnabled && <button
            type="button"
            disabled={outOfStock}
            onClick={() => void commitAdd(false)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-bold text-on-primary shadow-sm hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            <AppIcon name="plus" size={13} />
            <span>{outOfStock ? 'Out of Stock' : `Add ${qty} to Bag`}</span>
          </button>}
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => void commitAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-bold text-on-accent shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <AppIcon name="shoppingCart" size={13} />
            <span>Buy Now →</span>
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-[0.95fr,1.05fr]">
          {/* Craft Image & Branch Stock Breakdown */}
          <div className="space-y-3">
            <div className="relative h-64 overflow-hidden rounded-2xl border border-border bg-elevated">
              <img
                src={getProductVisual(`${resolvedProduct.sku} ${resolvedProduct.title}`)}
                alt={resolvedProduct.title}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-surface/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
                <AppIcon name="mapPin" size={11} />
                {originName}
              </span>
              {inBagForProduct > 0 && (
                <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                  In Bag: {inBagForProduct}
                </span>
              )}
            </div>

            <div className="space-y-2 rounded-2xl border border-border bg-elevated/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-text-secondary">Branch Stock Availability</span>
                <span className="font-mono font-bold text-text-primary tabular-nums">
                  {detailLoading ? 'Checking…' : `${available} units ready`}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-primary-soft">
                <div
                  style={{ width: `${Math.min(100, (available / 30) * 100)}%` }}
                  className={`h-full rounded-full ${outOfStock ? 'bg-rose-500' : 'bg-primary'}`}
                />
              </div>

              {activeBranchRows.length > 0 && (
                <div className="space-y-1.5 border-t border-border/70 pt-2">
                  {activeBranchRows.map((inv) => (
                    <div
                      key={`${inv.branchId}-${inv.variantId}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="font-semibold text-text-primary">
                        {inv.branch?.name ?? 'Local Fulfilment Branch'}
                      </span>
                      <span className="font-mono text-text-muted">
                        {inv.availableQty} ready · Ships to {inv.fulfilmentCountries.join(', ') || 'Global'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Complete Narrative, Variant & Quantity Picker */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase text-primary">
                {resolvedProduct.category.replace(/_/g, ' ')}
              </span>
              <StatusBadge status={available > 0 ? 'confirmed' : 'cancelled'} />
            </div>

            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Artisan Direct Price
              </span>
              <p className="mt-0.5 font-mono text-3xl font-extrabold text-primary tabular-nums">
                {formatPrice(activeVariant.unitPriceMinor, resolvedProduct.baseCurrency)}
              </p>
            </div>

            <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
              {resolvedProduct.description}
            </p>

            {/* Variant / Edition Selector */}
            {variants.length > 1 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Edition / Size
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((v) => {
                    const selected = v.id === activeVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQty(1);
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          selected
                            ? 'bg-primary text-on-primary shadow-sm'
                            : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Interactive Quantity Selector */}
            <div className="flex items-center justify-between rounded-2xl border border-border bg-elevated/60 px-4 py-3">
              <span className="text-xs font-bold text-text-primary">Order Quantity</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={outOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-sm font-bold text-text-primary hover:border-primary disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-8 text-center font-mono text-sm font-extrabold text-text-primary tabular-nums">
                  {outOfStock ? 0 : qty}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || qty >= Math.max(1, available)}
                  onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-sm font-bold text-text-primary hover:border-primary disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full Product Specifications Table/Grid */}
        <DetailGrid
          fields={[
            { label: 'SKU Code', value: resolvedProduct.sku, mono: true },
            { label: 'Product ID', value: resolvedProduct.id, mono: true },
            { label: 'Edition', value: activeVariant.label },
            { label: 'Category', value: resolvedProduct.category.replace(/_/g, ' ') },
            { label: 'Linked Destination', value: originName },
            {
              label: 'Shipping Weight',
              value: resolvedProduct.weightGrams
                ? `${resolvedProduct.weightGrams} g`
                : 'Standard Craft Parcel',
            },
            {
              label: 'Line Total',
              value: formatPrice(
                activeVariant.unitPriceMinor * (outOfStock ? 0 : qty),
                resolvedProduct.baseCurrency,
              ),
            },
          ]}
          rawData={resolvedProduct}
        />
      </div>
    </ResponsiveDialog>
  );
}
