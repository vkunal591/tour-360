'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { type HomepageSectionConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { getProductVisual } from '@/lib/visuals';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { CraftInspectDialog } from './helpers/CraftInspectDialog';
import {
  DEMO_GUIDE_CRAFTS,
  getDefaultVariantId,
  GuideCraftProduct,
  HUB_GUIDES,
  matchGuideForProduct,
} from './helpers/guidesCraftsData';

export type { GuideCraftProduct };

export function GuidesAndCraftsSection({
  products,
  isLoading = false,
  sectionConfig,
}: {
  products: GuideCraftProduct[];
  isLoading?: boolean;
  sectionConfig?: HomepageSectionConfig;
}) {
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const [selectedHub, setSelectedHub] = useState<string>(HUB_GUIDES[0].id);
  const [inspectProduct, setInspectProduct] = useState<GuideCraftProduct | null>(null);

  const maxCraftItems = Math.max(1, Math.min(8, Math.trunc(sectionConfig?.maxItems ?? 2)));
  const activeProducts = useMemo(() => (products.length > 0 ? products : DEMO_GUIDE_CRAFTS), [products]);
  const activeGuide = useMemo(() => HUB_GUIDES.find((g) => g.id === selectedHub) ?? HUB_GUIDES[0], [selectedHub]);
  const visibleProducts = useMemo(() => activeProducts.filter((p) => matchGuideForProduct(p)?.id === selectedHub).slice(0, maxCraftItems), [activeProducts, selectedHub, maxCraftItems]);

  const getBagQty = (productId: string) => cartItems.filter((i) => i.productId === productId).reduce((sum, item) => sum + item.qty, 0);

  const handleAddToBag = (prod: GuideCraftProduct) => {
    if (!siteConfig?.features.productSales) return;
    addItem({ productId: prod.id, variantId: getDefaultVariantId(prod), title: prod.title, qty: 1, unitPriceMinor: prod.basePriceMinor, currency: prod.baseCurrency });
    pushToast({ variant: 'success', title: 'Added to Bag', message: `${prod.title} added to your shopping bag.` });
  };

  if (!siteConfig?.features.marketplace) return null;

  return (
    <section id="field-notes-makers" className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'FIELD NOTES & MAKERS'}
        title={sectionConfig?.title || 'Meet the Guide. Discover the Maker.'}
        subtitle={sectionConfig?.subtitle || 'Choose a destination to explore its local guide and the handmade pieces connected to their place.'}
      />

      <nav aria-label="Choose a destination" className="mt-7 flex flex-wrap gap-2 border-b border-border">
        {HUB_GUIDES.map((hub) => (
          <button
            key={hub.id}
            type="button"
            aria-pressed={selectedHub === hub.id}
            onClick={() => setSelectedHub(hub.id)}
            className={`border-b-2 px-3 py-3 text-xs font-bold transition sm:px-5 ${selectedHub === hub.id ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:border-border hover:text-text-primary'}`}
          >
            {hub.cityLabel}
          </button>
        ))}
      </nav>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.4fr)] lg:gap-12">
        <article className="flex flex-col justify-between border-l-2 border-primary pl-5 sm:pl-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">From the {activeGuide.cityLabel} field</p>
            <h3 className="mt-3 text-xl font-extrabold text-text-primary">{activeGuide.guideName}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5 font-semibold"><AppIcon name="shieldCheck" size={14} className="text-primary" />Verified local guide</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{activeGuide.languages}</span>
            </div>
            <blockquote className="mt-6 text-sm leading-relaxed text-text-secondary sm:text-base">{activeGuide.fieldNote}</blockquote>
          </div>
          {siteConfig.features.destinationDiscovery && siteConfig.features.tourBookings && (
            <Link href={activeGuide.destinationHref} className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover">
              <AppIcon name="video360" size={14} /><span>Explore {activeGuide.cityLabel} with a guide</span>
            </Link>
          )}
        </article>

        <div className="min-w-0 border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Made in {activeGuide.cityLabel}</p>
              <h3 className="mt-1 text-lg font-extrabold text-text-primary">Pieces with a local story</h3>
            </div>
            {siteConfig.features.marketplace && (
              <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                <span>Visit marketplace</span><AppIcon name="arrowRight" size={13} />
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">{[1, 2].map((n) => <div key={n} className="h-64 animate-pulse rounded-xl bg-elevated" />)}</div>
          ) : visibleProducts.length > 0 ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {visibleProducts.map((prod) => {
                const bagQty = getBagQty(prod.id);
                return (
                  <article key={prod.id} className="group min-w-0 border-b border-border pb-4">
                    {siteConfig.features.productSales && (
                      <button type="button" onClick={() => setInspectProduct(prod)} aria-label={`Inspect ${prod.title}`} className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-elevated text-left">
                        <img src={getProductVisual(`${prod.sku} ${prod.title}`)} alt={prod.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                        <span className="absolute left-2 top-2 rounded-full bg-slate-950/80 px-2.5 py-1 text-[10px] font-bold text-white">Made near {activeGuide.cityLabel}</span>
                      </button>
                    )}
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-text-primary">{prod.title}</h4>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-secondary">{prod.description}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-text-primary tabular-nums">{formatPrice(prod.basePriceMinor, prod.baseCurrency)}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button type="button" onClick={() => setInspectProduct(prod)} className="inline-flex items-center gap-1 text-xs font-bold text-text-secondary transition hover:text-primary"><AppIcon name="eye" size={13} /><span>Details</span></button>
                      <button type="button" onClick={() => handleAddToBag(prod)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-on-primary transition hover:bg-primary-hover"><AppIcon name="shoppingCart" size={12} /><span>{bagQty > 0 ? `In Bag (${bagQty}) +` : 'Add to Bag'}</span></button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 border-l-2 border-border py-3 pl-4">
              <p className="text-sm font-semibold text-text-primary">No linked crafts are listed for {activeGuide.cityLabel} yet.</p>
              <p className="mt-1 text-xs text-text-secondary">Browse the marketplace to discover more pieces from our artisan branches.</p>
            </div>
          )}
        </div>
      </div>

      <CraftInspectDialog
        product={inspectProduct}
        canBook={Boolean(siteConfig.features.destinationDiscovery && siteConfig.features.tourBookings)}
        canBuy={Boolean(siteConfig.features.productSales)}
        formatPrice={formatPrice}
        onClose={() => setInspectProduct(null)}
        onAddToBag={handleAddToBag}
      />
    </section>
  );
}
