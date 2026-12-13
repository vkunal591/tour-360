'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CurrencyCode } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { getProductVisual } from '@/lib/visuals';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

export interface GuideCraftProduct {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; name: string };
}

interface HubGuideInfo {
  id: string;
  cityLabel: string;
  guideName: string;
  languages: string;
  fieldNote: string;
  destinationHref: string;
}

const HUB_GUIDES: HubGuideInfo[] = [
  {
    id: 'agra',
    cityLabel: 'Agra',
    guideName: 'Rohan Sharma',
    languages: 'EN / HI / FR',
    fieldNote:
      '“Ask me during the live Taj Mahal courtyard walk to pan toward the Taj Ganj inlay workshops—each floral motif uses real malachite and lapis.”',
    destinationHref: '/destinations/taj-mahal-agra',
  },
  {
    id: 'kyoto',
    cityLabel: 'Kyoto',
    guideName: 'Kenji Takahashi',
    languages: 'EN / JA',
    fieldNote:
      '“Our morning Arashiyama 360° route passes three family-run kilns where every stoneware piece is signed and dated for contemporary export.”',
    destinationHref: '/destinations/kyoto-arashiyama',
  },
  {
    id: 'jaipur',
    cityLabel: 'Jaipur',
    guideName: 'Meera Rathore',
    languages: 'EN / HI / ES',
    fieldNote:
      '“During golden hour at Hawa Mahal we zoom into the jharokha latticework—the exact geometric motifs our Jaipur weavers stamp onto silk.”',
    destinationHref: '/destinations/hawa-mahal-jaipur',
  },
  {
    id: 'rome',
    cityLabel: 'Rome',
    guideName: 'Marco Bellini',
    languages: 'EN / IT',
    fieldNote:
      '“Inside the Colosseum arena walk, we trace the travertine quarry marks—matched by our Roman stone artisans in these relief coasters.”',
    destinationHref: '/destinations/colosseum-rome',
  },
];

const DEMO_GUIDE_CRAFTS: GuideCraftProduct[] = [
  {
    id: 'demo-craft-agra-marble',
    sku: 'T360-AGRA-MRB-01',
    title: 'Pietra Dura Makrana Marble Inlay Box',
    category: 'Marble & Stone',
    description:
      'Hand-carved Makrana marble keepsake box inlaid with natural malachite, jasper, and lapis lazuli in the Taj Ganj artisan quarter.',
    basePriceMinor: 8400,
    baseCurrency: 'USD',
    weightGrams: 620,
    totalAvailableQty: 18,
    variantsJson: [{ id: 'agra-mrb-4in', name: '4-Inch Classic' }],
    destination: { id: 'agra', name: 'Taj Mahal · Agra' },
  },
  {
    id: 'demo-craft-kyoto-tea',
    sku: 'T360-KYOTO-CER-02',
    title: 'Arashiyama Bamboo & Raku Tea Set',
    category: 'Ceramics',
    description:
      'Small-batch Kyoto stoneware matcha bowl paired with a hand-split bamboo whisk and cedar tray signed by local kiln artisans.',
    basePriceMinor: 6800,
    baseCurrency: 'USD',
    weightGrams: 540,
    totalAvailableQty: 14,
    variantsJson: [{ id: 'kyoto-cer-std', name: 'Moss Glaze Edition' }],
    destination: { id: 'kyoto', name: 'Arashiyama · Kyoto' },
  },
  {
    id: 'demo-craft-jaipur-textile',
    sku: 'T360-JAIPUR-TXT-03',
    title: 'Sanganeri Hand-Block Printed Silk Stole',
    category: 'Textiles',
    description:
      'Natural indigo and madder-root botanical motifs hand-stamped onto mulberry silk by third-generation Jaipur block printers.',
    basePriceMinor: 5200,
    baseCurrency: 'USD',
    weightGrams: 210,
    totalAvailableQty: 25,
    variantsJson: [{ id: 'jaipur-txt-ind', name: 'Indigo Jharokha' }],
    destination: { id: 'jaipur', name: 'Hawa Mahal · Jaipur' },
  },
  {
    id: 'demo-craft-rome-travertine',
    sku: 'T360-ROME-STN-04',
    title: 'Roman Travertine Relief Coaster Set',
    category: 'Heritage Keepsakes',
    description:
      'Architectural travertine stone coasters etched with Colosseum arch geometry and sealed with natural beeswax.',
    basePriceMinor: 4600,
    baseCurrency: 'USD',
    weightGrams: 780,
    totalAvailableQty: 20,
    variantsJson: [{ id: 'rome-stn-set4', name: 'Set of 4' }],
    destination: { id: 'rome', name: 'Colosseum · Rome' },
  },
];

function getDefaultVariantId(product: GuideCraftProduct): string {
  const first = product.variantsJson?.[0];
  if (first && typeof first === 'object' && 'id' in first && typeof first.id === 'string') {
    return first.id;
  }
  return product.sku || 'default';
}

function matchGuideForProduct(prod: GuideCraftProduct): HubGuideInfo | undefined {
  const haystack = `${prod.destination?.id ?? ''} ${prod.destination?.name ?? ''} ${prod.sku} ${prod.title}`.toLowerCase();
  return HUB_GUIDES.find(
    (g) => haystack.includes(g.id) || haystack.includes(g.cityLabel.toLowerCase()),
  );
}

export function GuidesAndCraftsSection({
  products,
  isLoading = false,
}: {
  products: GuideCraftProduct[];
  isLoading?: boolean;
}) {
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const [selectedHub, setSelectedHub] = useState<string>(HUB_GUIDES[0].id);
  const [inspectProduct, setInspectProduct] = useState<GuideCraftProduct | null>(null);

  const activeProducts = useMemo(
    () => (products.length > 0 ? products : DEMO_GUIDE_CRAFTS),
    [products],
  );

  const activeGuide = useMemo(
    () => HUB_GUIDES.find((g) => g.id === selectedHub) ?? HUB_GUIDES[0],
    [selectedHub],
  );

  const visibleProducts = useMemo(() => {
    const filtered = activeProducts.filter((p) => matchGuideForProduct(p)?.id === selectedHub);
    return filtered.slice(0, 2);
  }, [activeProducts, selectedHub]);

  const getBagQty = (productId: string) =>
    cartItems
      .filter((i) => i.productId === productId)
      .reduce((sum, item) => sum + item.qty, 0);

  const handleAddToBag = (prod: GuideCraftProduct) => {
    if (!siteConfig?.features.productSales) return;
    addItem({
      productId: prod.id,
      variantId: getDefaultVariantId(prod),
      title: prod.title,
      qty: 1,
      unitPriceMinor: prod.basePriceMinor,
      currency: prod.baseCurrency,
    });
    pushToast({
      variant: 'success',
      title: 'Added to Bag',
      message: `${prod.title} added to your shopping bag.`,
    });
  };

  if (!siteConfig?.features.marketplace) return null;

  return (
    <section id="field-notes-makers" className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark="FIELD NOTES & MAKERS"
        title="Meet the Guide. Discover the Maker."
        subtitle="Choose a destination to explore its local guide and the handmade pieces connected to their place."
      />

      <nav aria-label="Choose a destination" className="mt-7 flex flex-wrap gap-2 border-b border-border">
        {HUB_GUIDES.map((hub) => {
          const active = selectedHub === hub.id;
          return (
            <button
              key={hub.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedHub(hub.id)}
              className={`border-b-2 px-3 py-3 text-xs font-bold transition sm:px-5 ${
                active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-secondary hover:border-border hover:text-text-primary'
              }`}
            >
              {hub.cityLabel}
            </button>
          );
        })}
      </nav>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.4fr)] lg:gap-12">
        <article className="flex flex-col justify-between border-l-2 border-primary pl-5 sm:pl-7">
        <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              From the {activeGuide.cityLabel} field
            </p>
            <h3 className="mt-3 text-xl font-extrabold text-text-primary">
              {activeGuide.guideName}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <AppIcon name="shieldCheck" size={14} className="text-primary" />
                Verified local guide
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{activeGuide.languages}</span>
            </div>
            <blockquote className="mt-6 text-sm leading-relaxed text-text-secondary sm:text-base">
              {activeGuide.fieldNote}
            </blockquote>
          </div>
          {siteConfig.features.destinationDiscovery && siteConfig.features.tourBookings && (
            <Link
              href={activeGuide.destinationHref}
              className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
            >
              <AppIcon name="video360" size={14} />
              <span>Explore {activeGuide.cityLabel} with a guide</span>
            </Link>
          )}
        </article>

        <div className="min-w-0 border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Made in {activeGuide.cityLabel}
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-text-primary">
                Pieces with a local story
              </h3>
            </div>
            {siteConfig.features.marketplace && (
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <span>Visit marketplace</span>
                <AppIcon name="arrowRight" size={13} />
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[1, 2].map((n) => (
                <div key={n} className="h-64 animate-pulse rounded-xl bg-elevated" />
              ))}
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {visibleProducts.map((prod) => {
                const bagQty = getBagQty(prod.id);
                return (
                  <article key={prod.id} className="group min-w-0 border-b border-border pb-4">
                    {siteConfig.features.productSales && <button
                      type="button"
                      onClick={() => setInspectProduct(prod)}
                      aria-label={`Inspect ${prod.title}`}
                      className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-elevated text-left"
                    >
                      <img
                        src={getProductVisual(`${prod.sku} ${prod.title}`)}
                        alt={prod.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-slate-950/80 px-2.5 py-1 text-[10px] font-bold text-white">
                        Made near {activeGuide.cityLabel}
                      </span>
                    </button>}

                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-text-primary">{prod.title}</h4>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-secondary">
                          {prod.description}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-text-primary tabular-nums">
                        {formatPrice(prod.basePriceMinor, prod.baseCurrency)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectProduct(prod)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-text-secondary transition hover:text-primary"
                      >
                        <AppIcon name="eye" size={13} />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddToBag(prod)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-on-primary transition hover:bg-primary-hover"
                      >
                        <AppIcon name="shoppingCart" size={12} />
                        <span>{bagQty > 0 ? `In Bag (${bagQty}) +` : 'Add to Bag'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 border-l-2 border-border py-3 pl-4">
              <p className="text-sm font-semibold text-text-primary">
                No linked crafts are listed for {activeGuide.cityLabel} yet.
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Browse the marketplace to discover more pieces from our artisan branches.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Inspect Craft Dialog */}
      <ResponsiveDialog
        open={Boolean(inspectProduct)}
        onClose={() => setInspectProduct(null)}
        title={inspectProduct?.title ?? 'Craft Details'}
        subtitle={inspectProduct?.destination?.name ?? inspectProduct?.category}
        size="md"
        footer={
          inspectProduct ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {siteConfig.features.destinationDiscovery &&
                siteConfig.features.tourBookings &&
                matchGuideForProduct(inspectProduct) && (
                <Link
                  href={matchGuideForProduct(inspectProduct)!.destinationHref}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Book {matchGuideForProduct(inspectProduct)!.cityLabel} 360° Tour →
                </Link>
              )}
              {siteConfig.features.productSales && <button
                type="button"
                onClick={() => {
                  handleAddToBag(inspectProduct);
                  setInspectProduct(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
              >
                <AppIcon name="shoppingCart" size={14} />
                <span>Add to Bag</span>
              </button>}
            </div>
          ) : null
        }
      >
        {inspectProduct && (
          <div className="space-y-4">
            <div className="h-52 overflow-hidden rounded-2xl bg-elevated">
              <img
                src={getProductVisual(`${inspectProduct.sku} ${inspectProduct.title}`)}
                alt={inspectProduct.title}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">
              {inspectProduct.description}
            </p>
            <DetailGrid
              fields={[
                { label: 'SKU', value: inspectProduct.sku, mono: true },
                {
                  label: 'Price',
                  value: formatPrice(inspectProduct.basePriceMinor, inspectProduct.baseCurrency),
                  mono: true,
                },
                {
                  label: 'Origin Hub',
                  value: inspectProduct.destination?.name ?? 'Central Heritage Guild',
                },
                {
                  label: 'Curating Guide',
                  value: matchGuideForProduct(inspectProduct)?.guideName ?? 'Local artisan guild',
                },
                { label: 'Parcel Weight', value: `${inspectProduct.weightGrams} g` },
                {
                  label: 'Authenticity',
                  value: 'Contemporary Handcrafted Export Certified',
                },
              ]}
            />
          </div>
        )}
      </ResponsiveDialog>
    </section>
  );
}
