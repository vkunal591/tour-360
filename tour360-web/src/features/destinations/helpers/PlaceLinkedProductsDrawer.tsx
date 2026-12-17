'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { AppIcon } from '@/components/ui/AppIcon';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { addCraftToServerBag } from '../destinations.api';
import { filterAndSortLinkedProducts, LinkedProductItem } from '../destinations.model';
import { PlaceDrawerControls } from './PlaceDrawerControls';
import { PlaceDrawerViews } from './PlaceDrawerViews';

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
  const pushToast = useToastStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'stock_desc'>('featured');
  const [page, setPage] = useState(1);
  const [showAllUnpaginated, setShowAllUnpaginated] = useState(false);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    setSearchQuery('');
    setCategoryFilter('all');
    setSortBy('featured');
    setPage(1);
    setShowAllUnpaginated(false);
  }, [open, placeTitle]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => asideRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'Tab' && asideRef.current) {
        const focusables = Array.from(asideRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])')).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const [first, last] = [focusables[0], focusables[focusables.length - 1]];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === asideRef.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category).filter(Boolean))), [products]);
  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
    return map;
  }, [items]);
  const cartCount = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items]);
  const filtered = useMemo(() => filterAndSortLinkedProducts(products, categoryFilter, searchQuery, sortBy), [products, categoryFilter, searchQuery, sortBy]);

  const pageSize = viewMode === 'grid' ? 8 : 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleProducts = showAllUnpaginated ? filtered : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const quickAdd = async (p: LinkedProductItem) => {
    if (!productSalesEnabled) return;
    const available = typeof p.totalAvailableQty === 'number' ? p.totalAvailableQty : null;
    if (available !== null && available <= 0) return pushToast({ variant: 'warning', message: `${p.title} is currently out of stock.` });
    if (available !== null && (qtyByProduct.get(p.id) ?? 0) >= available) {
      return pushToast({ variant: 'warning', message: `Maximum available stock (${available}) of ${p.title} is already in your bag.` });
    }
    if (accessToken) {
      try { await addCraftToServerBag(p.id, 'default', 1); }
      catch (err) { return pushToast({ variant: 'error', message: getErrorMessage(err) }); }
    }
    addItem({ productId: p.id, variantId: 'default', title: p.title, qty: 1, unitPriceMinor: Number(p.basePriceMinor), currency: p.baseCurrency });
    pushToast({ variant: 'success', message: `${p.title} added to your shopping bag.` });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[55] flex justify-end">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" />
          <motion.aside ref={asideRef} tabIndex={-1} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} aria-label={`Place-linked products for ${placeTitle}`} className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-border bg-canvas shadow-2xl outline-none">
            <PlaceDrawerControls
              placeTitle={placeTitle}
              placeLocation={placeLocation}
              totalCount={products.length}
              searchQuery={searchQuery}
              onSearchChange={(q) => { setSearchQuery(q); setPage(1); }}
              sortBy={sortBy}
              onSortChange={(s) => { setSortBy(s); setPage(1); }}
              viewMode={viewMode}
              onViewModeChange={(m) => { setViewMode(m); setPage(1); }}
              categories={categories}
              categoryFilter={categoryFilter}
              onCategoryChange={(c) => { setCategoryFilter(c); setPage(1); }}
              onClose={onClose}
            />
            <div className="flex-1 overflow-y-auto p-5">
              <PlaceDrawerViews
                viewMode={viewMode}
                visibleProducts={visibleProducts}
                totalFilteredCount={filtered.length}
                pageSize={pageSize}
                safePage={safePage}
                totalPages={totalPages}
                showAllUnpaginated={showAllUnpaginated}
                qtyByProduct={qtyByProduct}
                productSalesEnabled={productSalesEnabled}
                formatPrice={formatPrice}
                onInspectProduct={onInspectProduct}
                onQuickAdd={quickAdd}
                onToggleShowAll={() => { setShowAllUnpaginated((v) => !v); setPage(1); }}
                onPageChange={setPage}
              />
            </div>
            {productSalesEnabled && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
                <span className="text-xs font-semibold text-text-secondary">Shopping Bag: <strong className="text-text-primary">{cartCount} item(s)</strong></span>
                <Link href="/orders?tab=cart" className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-bold text-on-accent transition hover:opacity-90">
                  <AppIcon name="shoppingCart" size={13} />
                  <span>Go to Bag &amp; Checkout →</span>
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
