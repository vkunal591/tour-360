'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { type HomepageSectionConfig } from '@tour360/shared-contracts';
import { AppIcon, type WebIconName } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePublicSiteConfig } from '@/lib/siteConfig';

/** Public Why Tour360 content is authored and published from Site Settings. */
export function GlobalExplorationStage({ sectionConfig }: { sectionConfig?: HomepageSectionConfig }) {
  const { data: siteConfig } = usePublicSiteConfig();
  const section = siteConfig?.whyTour360;
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const visibleCards = useMemo(
    () =>
      section?.cards
        ? sectionConfig?.maxItems
          ? section.cards.slice(0, Math.max(1, Math.trunc(sectionConfig.maxItems)))
          : section.cards
        : [],
    [section?.cards, sectionConfig?.maxItems],
  );

  useEffect(() => {
    setActiveCardId((currentId) =>
      visibleCards.some((card) => card.id === currentId)
        ? currentId
        : visibleCards[0]?.id ?? null,
    );
  }, [visibleCards]);

  if (!section?.enabled || visibleCards.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-labelledby="why-tour360-heading">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'WHY TOUR360'}
        title={sectionConfig?.title || section.heading}
        subtitle={sectionConfig?.subtitle || section.subtitle}
      />
      <div className="mt-8 flex flex-col gap-3 md:h-[460px] md:flex-row">
        {visibleCards.map((card, index) => {
          const expanded = activeCardId === card.id;

          return (
            <motion.article
              key={card.id}
              layout
              animate={{ flexGrow: expanded ? 5 : 1 }}
              transition={{ layout: { duration: 0.3, ease: 'easeOut' } }}
              onPointerEnter={() => setActiveCardId(card.id)}
              onFocusCapture={() => setActiveCardId(card.id)}
              data-expanded={expanded}
              style={{ flexBasis: 0, minWidth: 0 }}
              className="group relative isolate flex h-[112px] w-full flex-none overflow-hidden rounded-3xl border border-border bg-slate-950 shadow-sm transition-[height,box-shadow] duration-500 data-[expanded=true]:h-[460px] hover:shadow-xl md:h-full"
            >
              {card.imageUrl && <img src={card.imageUrl} alt={card.altText || card.title} loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
              <div className={`absolute inset-0 -z-10 transition-colors duration-500 ${expanded ? 'bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/5' : 'bg-slate-950/45 group-hover:bg-slate-950/30'}`} />
              <div className="absolute left-4 top-4 z-10">
                <span className="rounded-full border border-white/20 bg-slate-950/50 px-3 py-1 font-mono text-[10px] font-bold tracking-widest text-white/90 backdrop-blur-md">
                  {String(index + 1).padStart(2, '0')} / {String(section.cards.length).padStart(2, '0')}
                </span>
                <div className="mt-2 h-0.5 w-12 overflow-hidden rounded-full bg-white/30">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${expanded ? 'bg-primary' : 'bg-white/75'}`}
                    style={{ width: `${((index + 1) / section.cards.length) * 100}%` }}
                  />
                </div>
              </div>
              {expanded ? (
                <div className="mt-auto w-full p-3 text-white sm:p-5 md:p-6">
                  <div className="rounded-2xl border border-white/20 bg-slate-950/60 p-4 shadow-xl backdrop-blur-md sm:p-5">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-sky-200"><AppIcon name={card.icon as WebIconName} size={19} /></span>
                      {card.eyebrow && <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-sky-200">{card.eyebrow}</p>}
                    </div>
                    <h3 className="text-xl font-extrabold sm:text-2xl">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`why-tour360-card-details-${index}`}
                        onClick={() => setActiveCardId(card.id)}
                        className="line-clamp-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                      >
                        {card.title}
                      </button>
                    </h3>
                    <AnimatePresence initial={false}>
                      {(card.description || card.ctaLabel) && (
                        <motion.div
                          id={`why-tour360-card-details-${index}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: 'easeOut' }}
                          className="mt-3 max-w-3xl overflow-hidden"
                        >
                          {card.description && <p className="text-sm leading-relaxed text-slate-100">{card.description}</p>}
                          {card.ctaLabel && <Link href={card.ctaHref} className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-hover">{card.ctaLabel}<AppIcon name="arrowRight" size={13} /></Link>}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full flex-row items-center gap-4 px-5 pt-8 text-white md:flex-col md:justify-center md:gap-8 md:px-2 md:pt-12">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setActiveCardId(card.id)}
                    className="line-clamp-2 min-w-0 flex-1 text-left text-base font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:line-clamp-4 md:flex-none md:[writing-mode:vertical-rl] md:rotate-180 md:text-lg"
                  >
                    {card.title}
                  </button>
                  <AppIcon name="arrowRight" size={15} className="shrink-0 text-white/80" />
                </div>
              )}
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
