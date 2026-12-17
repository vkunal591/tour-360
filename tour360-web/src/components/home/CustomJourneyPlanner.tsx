'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { DEFAULT_BESPOKE_FORM_CONFIG, type HomepageSectionConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useToastStore } from '@/store/useToastStore';
import { BespokeConfiguratorCard } from './helpers/BespokeConfiguratorCard';
import type { BespokeHubPin, BespokeStageMode } from './helpers/bespokeEarthMath';
import { buildBespokeHubs, computeBespokeEstimate } from './helpers/BespokeSpotlightHeader';
import { getTodayIso, PLANNER_LANGUAGES, type PlannerDestItem, type PlannerTourItem } from './helpers/journeyPlannerUtils';

export type { PlannerDestItem, PlannerTourItem };

const BespokeEarthStage = dynamic(
  () => import('@/components/home/BespokeEarthStage').then((m) => m.BespokeEarthStage),
  { ssr: false, loading: () => <div className="absolute inset-0 bg-[#040B16]" /> },
);

export function CustomJourneyPlanner({
  destinations,
  tours,
  sectionConfig,
}: {
  destinations: PlannerDestItem[];
  tours: PlannerTourItem[];
  sectionConfig?: HomepageSectionConfig;
}) {
  const router = useRouter();
  const { formatPrice, currency } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const todayIso = getTodayIso();
  const bespoke = siteConfig?.bespokeForm ?? DEFAULT_BESPOKE_FORM_CONFIG;

  const hubs = useMemo(() => buildBespokeHubs(destinations), [destinations]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [stageMode, setStageMode] = useState<BespokeStageMode>('earth');
  const [stageZoom, setStageZoom] = useState(2.35);
  const [isFormOpen, setIsFormOpen] = useState(true);
  const [formatFilter, setFormatFilter] = useState('any');
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [travelerName, setTravelerName] = useState('');
  const [sessionMode, setSessionMode] = useState(bespoke.sessionModes.find((m) => m.enabled)?.id ?? 'private');
  const [guests, setGuests] = useState(2);
  const [preferredDate, setPreferredDate] = useState(todayIso);
  const [timeWindowId, setTimeWindowId] = useState(bespoke.timeWindows.find((w) => w.enabled)?.id ?? 'dawn');
  const [language, setLanguage] = useState('en');
  const [pacingStyle, setPacingStyle] = useState(bespoke.pacingStyles.find((p) => p.enabled)?.id ?? 'deep_heritage');
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState('');

  useEffect(() => { if (!selectedSlug && hubs[0]) setSelectedSlug(hubs[0].destSlug); }, [selectedSlug, hubs]);

  const selectedHub = useMemo(() => hubs.find((h) => h.destSlug === selectedSlug) ?? hubs[0], [hubs, selectedSlug]);
  const languageOptions = useMemo(() => PLANNER_LANGUAGES.filter((l) => siteConfig?.enabledLanguages.some((c) => c === l.value)), [siteConfig?.enabledLanguages]);
  useEffect(() => { if (languageOptions.length && !languageOptions.some((l) => l.value === language)) setLanguage(languageOptions[0].value); }, [language, languageOptions]);

  const matchingTours = useMemo(() => {
    const normalize = (exp: string) => (exp === 'three_sixty' ? '360' : exp === '2d_normal' ? 'two_d_normal' : exp);
    return tours
      .filter((t) => formatFilter === 'any' || normalize(t.experienceType) === formatFilter)
      .sort((a, b) => Number(b.destination?.slug === selectedSlug) - Number(a.destination?.slug === selectedSlug));
  }, [tours, selectedSlug, formatFilter]);

  const selectedTour = useMemo(
    () => matchingTours.find((t) => t.id === selectedPackageId) ?? matchingTours.find((t) => t.destination?.slug === selectedSlug) ?? matchingTours[0] ?? null,
    [matchingTours, selectedPackageId, selectedSlug],
  );
  const maxGuests = Math.min(bespoke.maxGuests, selectedTour?.maxParticipants ?? bespoke.maxGuests);
  const clampedGuests = Math.max(1, Math.min(maxGuests, guests));
  const estimatedTotalMinor = useMemo(
    () => computeBespokeEstimate({ selectedTour, sessionMode, guests: clampedGuests, bespoke, selectedOptionIds, notes }),
    [selectedTour, sessionMode, clampedGuests, bespoke, selectedOptionIds, notes],
  );

  const handleSelectDestination = (hub: BespokeHubPin) => {
    setSelectedSlug(hub.destSlug);
    const firstDestPkg = matchingTours.find((t) => t.destination?.slug === hub.destSlug);
    setSelectedPackageId(firstDestPkg?.id ?? '');
    setStageMode('satellite');
    setStageZoom(16.5);
  };

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    const pkg = tours.find((t) => t.id === pkgId);
    if (pkg?.destination?.slug) setSelectedSlug(pkg.destination.slug);
    setStageMode('walk');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTour || !selectedHub) return pushToast({ variant: 'warning', message: 'Select a destination and package before continuing.' });
    const params = new URLSearchParams({
      packageId: selectedTour.id, destination: selectedHub.destSlug, mode: sessionMode,
      guests: String(clampedGuests), lang: language, date: preferredDate, pacingStyle, timeWindowId,
    });
    if (travelerName.trim()) params.set('guest', travelerName.trim());
    if (selectedOptionIds.length > 0) params.set('customOptionIds', selectedOptionIds.join(','));
    if (notes.trim()) params.set('activity', notes.trim());
    if (couponCode.trim()) params.set('coupon', couponCode.trim());
    pushToast({ variant: 'success', message: 'Bespoke journey prepared — finalize your reservation details.' });
    router.push(`/bookings/new?${params.toString()}`);
  };

  if (!hubs.length || !tours.length || !selectedHub) return null;

  return (
    <section id="world-hubs" className="w-full overflow-x-clip">
      <div className="bg-white px-4 pb-6 pt-4 dark:bg-[#090D12] sm:px-6">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            watermark={sectionConfig?.watermark || 'BESPOKE'}
            title={sectionConfig?.title || bespoke.sectionTitle}
            subtitle={sectionConfig?.subtitle || bespoke.sectionSubtitle}
          />
        </div>
      </div>

      <div className="relative min-h-[620px] w-full overflow-hidden bg-[#040B16] lg:h-[calc(100dvh-5.5rem)] lg:max-h-[820px]">
        <BespokeEarthStage
          hubs={hubs} selectedHub={selectedHub} mode={stageMode} zoom={stageZoom} isFormOpen={isFormOpen}
          packageTitle={selectedTour?.title} onModeChange={setStageMode} onZoomChange={setStageZoom}
          onSelectHub={handleSelectDestination} onOpenForm={() => setIsFormOpen(true)}
        />

        <motion.aside
          initial={false}
          animate={{ x: isFormOpen ? 0 : '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="pointer-events-auto absolute inset-y-0 right-0 z-20 flex w-full max-w-[540px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0D131D] sm:w-[480px] lg:w-[520px]"
        >
          <button
            type="button"
            onClick={() => setIsFormOpen((open) => !open)}
            title={isFormOpen ? 'Hide journey drawer' : 'Open journey drawer'}
            aria-label={isFormOpen ? 'Hide journey drawer' : 'Open journey drawer'}
            aria-expanded={isFormOpen}
            className="absolute right-full top-1/2 z-30 flex h-24 w-8 -translate-y-1/2 flex-col items-center justify-center gap-1.5 rounded-l-2xl border border-r-0 border-slate-200 bg-white text-slate-900 shadow-[-6px_0_20px_rgba(0,0,0,0.28)] transition hover:bg-emerald-500 hover:text-slate-950 dark:border-white/20 dark:bg-slate-950 dark:text-white dark:hover:bg-emerald-500 dark:hover:text-slate-950"
          >
            <span className="h-5 w-1 rounded-full bg-current opacity-40" />
            <AppIcon name={isFormOpen ? 'chevronRight' : 'chevronLeft'} size={15} />
            <span className="h-5 w-1 rounded-full bg-current opacity-40" />
          </button>
          <BespokeConfiguratorCard
            bespoke={bespoke} features={siteConfig?.features} selectedHub={selectedHub} formatFilter={formatFilter}
            matchingTours={matchingTours} selectedTour={selectedTour} travelerName={travelerName} sessionMode={sessionMode}
            guests={clampedGuests} maxGuests={maxGuests} preferredDate={preferredDate} todayIso={todayIso}
            timeWindowId={timeWindowId} language={language} languageOptions={languageOptions} pacingStyle={pacingStyle}
            selectedOptionIds={selectedOptionIds} notes={notes} couponCode={couponCode}
            estimatedTotalMinor={estimatedTotalMinor} currency={selectedTour?.baseCurrency ?? currency} formatPrice={formatPrice}
            onFormatChange={setFormatFilter} onTravelerNameChange={setTravelerName} onSelectTour={handleSelectPackage}
            onModeChange={(m) => setSessionMode(m as typeof sessionMode)} onGuestsChange={setGuests} onDateChange={setPreferredDate}
            onTimeWindowChange={setTimeWindowId} onLanguageChange={setLanguage} onPacingChange={setPacingStyle}
            onToggleOption={(id) => setSelectedOptionIds((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])}
            onNotesChange={setNotes} onCouponChange={setCouponCode} onSubmit={handleSubmit}
          />
        </motion.aside>
      </div>
    </section>
  );
}
