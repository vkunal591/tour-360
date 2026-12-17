'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { type HomepageSectionConfig } from '@tour360/shared-contracts';
import type { PanoramaSphereHandle } from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { addCraftToServerBag } from '../destinations.api';
import { DestItem, LinkedProductItem } from '../destinations.model';
import { FeaturedInspectorBox } from './FeaturedInspectorBox';
import { PerspectiveDestinationCard, useNowMinute } from './FeaturedViewBoxPrimitives';
import { FullScreen360Modal } from './FullScreen360Modal';
import { PlaceLinkedProductsDrawer } from './PlaceLinkedProductsDrawer';
import { ProductDetailDialog } from './ProductDetailDialog';
import { SwipeCursorContainer } from './SwipeCursorContainer';
import { useCarouselDrag } from './useCarouselDrag';
import { useFeaturedInspectorData } from './useFeaturedInspectorData';

export type FeaturedDestRecord = DestItem;

export function FeaturedDestinationsInteractive({
  destinations,
  allProducts,
  sectionConfig,
}: {
  destinations: FeaturedDestRecord[];
  allProducts: LinkedProductItem[];
  sectionConfig?: HomepageSectionConfig;
}) {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const features = siteConfig?.features;
  const accessToken = useAuthStore((s) => s.accessToken);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
    return map;
  }, [items]);

  const [filterKey, setFilterKey] = useState<'all' | '360' | 'vr_webxr' | 'india' | 'global'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeEraIdx, setActiveEraIdx] = useState(0);
  const [isFull360View, setIsFull360View] = useState(false);
  const [fullViewAutoRotate, setFullViewAutoRotate] = useState(true);
  const [productsDrawerOpen, setProductsDrawerOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<LinkedProductItem | null>(null);
  const [navigationDirection, setNavigationDirection] = useState<-1 | 1>(1);
  const now = useNowMinute();

  const viewBoxRef = useRef<HTMLDivElement>(null);
  const fullSphereRef = useRef<PanoramaSphereHandle>(null);
  const fullCompassRef = useRef<HTMLSpanElement>(null);
  const carousel = useCarouselDrag();
  const inspector = useFeaturedInspectorData({ destinations, allProducts, features, filterKey, selectedId });

  useEffect(() => { setProductsDrawerOpen(false); setInspectedProduct(null); }, [selectedId, filterKey]);
  useEffect(() => {
    if (!features?.destinationDiscovery) { setSelectedId(null); setFilterKey('all'); }
    if (selectedId && !inspector.filteredCards.some((card) => card.id === selectedId)) setSelectedId(null);
    if (!features?.live360) setIsFull360View(false);
    if (!features?.marketplace) { setProductsDrawerOpen(false); setInspectedProduct(null); }
    if ((filterKey === '360' && !features?.live360) || (filterKey === 'vr_webxr' && !features?.webxrVr && !features?.historicalExperiences)) setFilterKey('all');
  }, [features, filterKey, inspector.filteredCards, selectedId]);

  useEffect(() => {
    if (!isFull360View) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (productsDrawerOpen || inspectedProduct) return;
      if (e.key === 'Escape') setIsFull360View(false);
      else if (e.key === 'ArrowLeft') fullSphereRef.current?.nudgeYawPitch(-28, 0);
      else if (e.key === 'ArrowRight') fullSphereRef.current?.nudgeYawPitch(28, 0);
      else if (e.key === 'ArrowUp') fullSphereRef.current?.nudgeYawPitch(0, 18);
      else if (e.key === 'ArrowDown') fullSphereRef.current?.nudgeYawPitch(0, -18);
    };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [isFull360View, productsDrawerOpen, inspectedProduct]);

  const hopDestination = (dir: -1 | 1) => {
    if (!inspector.filteredCards.length) return;
    const nextIdx = ((inspector.activeIdx >= 0 ? inspector.activeIdx : 0) + dir + inspector.filteredCards.length) % inspector.filteredCards.length;
    setNavigationDirection(dir);
    setSelectedId(inspector.filteredCards[nextIdx].id);
    setActiveEraIdx(0);
    fullSphereRef.current?.panTo(35, 4, 68);
  };

  useEffect(() => {
    if (!inspector.activeCard || isFull360View) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input, textarea, select'))) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); hopDestination(e.key === 'ArrowLeft' ? -1 : 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspector.activeCard, isFull360View, inspector.activeIdx, inspector.filteredCards]);

  const handleAddCraft = async (craft: LinkedProductItem) => {
    if (!features?.productSales) return;
    const avail = typeof craft.totalAvailableQty === 'number' ? craft.totalAvailableQty : null;
    if (avail !== null && avail <= 0) return pushToast({ variant: 'warning', message: `${craft.title} is currently out of stock.` });
    if (avail !== null && (qtyByProduct.get(craft.id) ?? 0) >= avail) return pushToast({ variant: 'warning', message: `Maximum available stock (${avail}) of ${craft.title} is already in your bag.` });
    if (accessToken) {
      try { await addCraftToServerBag(craft.id, 'default', 1); }
      catch (error) { return pushToast({ variant: 'error', message: getErrorMessage(error) }); }
    }
    addItem({ productId: craft.id, variantId: 'default', title: craft.title, qty: 1, unitPriceMinor: Number(craft.basePriceMinor), currency: craft.baseCurrency });
    pushToast({ variant: 'success', message: `${craft.title} added to your shopping bag.` });
  };

  if (!siteConfig || !features?.destinationDiscovery || inspector.filteredCards.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading watermark={sectionConfig?.watermark || 'DESTINATIONS'} title={sectionConfig?.title || 'Featured Destinations'} subtitle={sectionConfig?.subtitle || 'Choose an enabled destination to explore its available stories and experiences.'} />
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {[
          { key: 'all', label: 'All Highlights' },
          ...(features.live360 ? [{ key: '360' as const, label: 'Live 360° Ready' }] : []),
          ...(features.webxrVr || features.historicalExperiences ? [{ key: 'vr_webxr' as const, label: 'WebXR & Historical' }] : []),
          { key: 'india', label: 'India Heritage' },
          { key: 'global', label: 'Europe & Asia' },
        ].map((tab) => (
          <button key={tab.key} type="button" onClick={() => { setFilterKey(tab.key as typeof filterKey); setSelectedId(null); setIsFull360View(false); }} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${filterKey === tab.key ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'}`}>{tab.label}</button>
        ))}
      </div>

      <SwipeCursorContainer onSwipeLeft={() => hopDestination(1)} onSwipeRight={() => hopDestination(-1)}>
        <div ref={viewBoxRef} className="scroll-mt-24">
          <FeaturedInspectorBox activeCard={inspector.activeCard} features={features} now={now} navigationDirection={navigationDirection} inspectorTimeline={inspector.inspectorTimeline} activeEraIdx={activeEraIdx} onEraSelect={setActiveEraIdx} toursLoading={inspector.toursLoading} availableTours={inspector.availableTours} guides={inspector.guides} productsLoading={inspector.productsLoading} linkedProducts={inspector.linkedProducts} qtyByProduct={qtyByProduct} formatPrice={formatPrice} onHop={hopDestination} onOpenFull360={() => { setFullViewAutoRotate(true); setIsFull360View(true); }} onClose={() => setSelectedId(null)} onOpenProductsDrawer={() => setProductsDrawerOpen(true)} onInspectProduct={setInspectedProduct} onAddCraft={(c) => void handleAddCraft(c)} />
        </div>
      </SwipeCursorContainer>

      <div className="destination-carousel mt-7 overflow-hidden" aria-label="Featured destinations carousel" onPointerDown={carousel.onPointerDown} onPointerMove={carousel.onPointerMove} onPointerUp={carousel.finishPointer} onPointerCancel={carousel.finishPointer} onWheel={carousel.onWheel} onClickCapture={(e) => { if (carousel.suppressClickRef.current) { e.preventDefault(); e.stopPropagation(); } }} onMouseEnter={() => carousel.setIsCarouselPaused(true)} onMouseLeave={() => carousel.setIsCarouselPaused(false)} onFocusCapture={() => carousel.setIsCarouselPaused(true)} onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) carousel.setIsCarouselPaused(false); }}>
        <div ref={carousel.carouselTrackRef} className="destination-carousel-track flex w-max gap-5" style={{ animationDuration: `${Math.max(inspector.filteredCards.length * 7, 28)}s`, animationPlayState: carousel.isCarouselPaused ? 'paused' : 'running' }}>
          {[0, 1].map((copy) => (
            <div key={`destination-carousel-group-${copy}`} className="flex shrink-0 gap-5" aria-hidden={copy === 1}>
              {inspector.filteredCards.map((card) => (
                <div key={`${copy}-${card.id}`} className="w-[min(82vw,340px)] shrink-0 sm:w-[min(42vw,360px)] lg:w-[calc((100vw-128px)/3)] lg:max-w-[390px]">
                  <PerspectiveDestinationCard card={card} selected={selectedId === card.id} now={now} onSelect={() => { setSelectedId((p) => { const n = p === card.id ? null : card.id; if (n && viewBoxRef.current) window.setTimeout(() => viewBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80); return n; }); setActiveEraIdx(0); }} onPrefetch={() => inspector.prefetchDestination(card)} onCancelPrefetch={inspector.cancelPrefetch} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <Link href="/destinations" className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-bold text-text-primary shadow-sm transition hover:border-primary hover:text-primary"><span>Explore All Destinations</span><AppIcon name="arrowRight" size={13} /></Link>
      </div>

      <FullScreen360Modal open={Boolean(features.live360 && isFull360View && inspector.activeCard)} activeCard={inspector.activeCard} features={features} now={now} fullSphereRef={fullSphereRef} fullCompassRef={fullCompassRef} fullViewAutoRotate={fullViewAutoRotate} onToggleAutoRotate={() => setFullViewAutoRotate((v) => !v)} inspectorTimeline={inspector.inspectorTimeline} activeEraIdx={activeEraIdx} onSelectEra={setActiveEraIdx} availableTours={inspector.availableTours} linkedProducts={inspector.linkedProducts} formatPrice={formatPrice} onHop={hopDestination} onInspectProduct={setInspectedProduct} onOpenProductsDrawer={() => setProductsDrawerOpen(true)} onClose={() => setIsFull360View(false)} />
      <PlaceLinkedProductsDrawer open={productsDrawerOpen && features.marketplace && Boolean(inspector.activeCard)} onClose={() => setProductsDrawerOpen(false)} placeTitle={inspector.activeCard?.title ?? ''} placeLocation={inspector.activeCard?.location ?? ''} products={inspector.linkedProducts} productSalesEnabled={features.productSales} onInspectProduct={setInspectedProduct} />
      <ProductDetailDialog product={features.marketplace ? inspectedProduct : null} placeFallbackName={inspector.activeCard?.title} productSalesEnabled={features.productSales} onClose={() => setInspectedProduct(null)} />
    </section>
  );
}
