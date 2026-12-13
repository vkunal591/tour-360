'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { CURRENCIES, type CurrencyCode } from '@tour360/shared-contracts';
import { type RealHubPin } from '@/components/home/RealHubMap';
import { AppIcon } from '@/components/ui/AppIcon';

const RealHubMap = dynamic(
  () => import('@/components/home/RealHubMap').then((m) => m.RealHubMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[390px] w-full animate-pulse items-center justify-center rounded-3xl border border-border bg-elevated text-xs font-semibold text-text-muted sm:h-[430px]">
        Loading live interactive world map...
      </div>
    ),
  },
);
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useToastStore } from '@/store/useToastStore';

export interface PlannerDestItem {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  country?: { name: string };
  city?: { name: string };
  latitude?: number | string | null;
  longitude?: number | string | null;
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

export interface PlannerTourItem {
  id: string;
  title: string;
  experienceType: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
  minParticipants?: number;
  maxParticipants?: number;
  destination?: { id: string; slug: string; name: string };
}

type TravelSeason = 'any' | 'spring' | 'summer' | 'autumn' | 'winter';

function getSeasonPreferredDate(season: Exclude<TravelSeason, 'any'>, latitude: number): string {
  const isSouthernHemisphere = Number.isFinite(latitude) && latitude < 0;
  const monthsBySeason: Record<Exclude<TravelSeason, 'any'>, number[]> = isSouthernHemisphere
    ? { spring: [9, 10, 11], summer: [12, 1, 2], autumn: [3, 4, 5], winter: [6, 7, 8] }
    : { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] };
  const today = new Date();
  const currentMonth = today.getMonth() + 1;

  if (monthsBySeason[season].includes(currentMonth)) {
    return getTodayIso();
  }

  const startMonth = monthsBySeason[season][0];
  const year = today.getFullYear() + (startMonth <= currentMonth ? 1 : 0);
  return `${year}-${String(startMonth).padStart(2, '0')}-01`;
}

function getExperienceLabel(experienceType: string): string {
  if (experienceType === 'three_sixty' || experienceType === '360') return 'Live 360°';
  if (experienceType === 'vr_webxr') return 'WebXR VR';
  if (experienceType === 'two_d_normal' || experienceType === '2d_normal') return '2D Guided';
  return experienceType.replace(/_/g, ' ');
}

function getClock(tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return 'Live';
  }
}

function getTodayIso(): string {
  const now = new Date();
  const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localNow.toISOString().slice(0, 10);
}

/**
 * Interactive Global Hub Studio & Live Custom Itinerary Builder (Band 5 / #world-hubs).
 * Keeps full bi-directional sync between map pins and form controls and hands off
 * all fields (including date, traveler name, guests, language, mode, activity) to /bookings/new.
 */
export function CustomJourneyPlanner({
  destinations,
  tours,
}: {
  destinations: PlannerDestItem[];
  tours: PlannerTourItem[];
}) {
  const router = useRouter();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);

  const todayIso = getTodayIso();

  const [selectedHubCity, setSelectedHubCity] = useState('');
  const [customName, setCustomName] = useState('');
  const [customDestSlug, setCustomDestSlug] = useState('');
  const [customStyle, setCustomStyle] = useState('any');
  const [customDuration, setCustomDuration] = useState('any');
  const [customSeason, setCustomSeason] = useState<TravelSeason>('any');
  const [customBudget, setCustomBudget] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<CurrencyCode | ''>('');
  const [customPackageId, setCustomPackageId] = useState('');
  const [customMode, setCustomMode] = useState<'private' | 'family' | 'public'>('private');
  const [customGuests, setCustomGuests] = useState(2);
  const [customLang, setCustomLang] = useState('en');
  const [customDate, setCustomDate] = useState(todayIso);
  const [customActivityNote, setCustomActivityNote] = useState('');
  const languageOptions = useMemo(
    () =>
      [
        { value: 'en', label: 'English (EN)' },
        { value: 'hi', label: 'Hindi (HI)' },
        { value: 'it', label: 'Italian (IT)' },
        { value: 'es', label: 'Spanish (ES)' },
      ].filter((option) =>
        siteConfig?.enabledLanguages.some((language) => language === option.value),
      ),
    [siteConfig?.enabledLanguages],
  );

  useEffect(() => {
    if (!languageOptions.some((option) => option.value === customLang)) {
      setCustomLang(languageOptions[0]?.value ?? '');
    }
  }, [customLang, languageOptions]);

  const matchedDestination = useMemo(
    () => destinations.find((d) => d.slug === customDestSlug),
    [destinations, customDestSlug],
  );

  const destinationTours = useMemo(
    () => tours.filter((tour) => tour.destination?.slug === customDestSlug),
    [tours, customDestSlug],
  );
  const styleOptions = useMemo(
    () => [...new Set(destinationTours.map((tour) => tour.experienceType))],
    [destinationTours],
  );
  const styleTours = useMemo(
    () => destinationTours.filter((tour) => customStyle === 'any' || tour.experienceType === customStyle),
    [destinationTours, customStyle],
  );
  const durationOptions = useMemo(
    () => [...new Set(styleTours.map((tour) => tour.durationMinutes))].sort((a, b) => a - b),
    [styleTours],
  );
  const budgetCurrencyOptions = useMemo(
    () => [...new Set(styleTours.map((tour) => tour.baseCurrency))],
    [styleTours],
  );

  useEffect(() => {
    if (customStyle !== 'any' && !styleOptions.includes(customStyle)) {
      setCustomStyle('any');
    }
  }, [customStyle, styleOptions]);

  useEffect(() => {
    if (customDuration !== 'any' && !durationOptions.includes(Number(customDuration))) {
      setCustomDuration('any');
    }
  }, [customDuration, durationOptions]);

  useEffect(() => {
    if (!budgetCurrencyOptions.includes(budgetCurrency as CurrencyCode)) {
      setBudgetCurrency(budgetCurrencyOptions[0] ?? '');
    }
  }, [budgetCurrency, budgetCurrencyOptions]);

  const matchingTours = useMemo(
    () => styleTours.filter((tour) => {
      const modes = tour.bookingModes?.length ? tour.bookingModes : ['private', 'family', 'public'];
      if (!modes.includes(customMode)) return false;
      if (customLang && !tour.supportedLanguages.includes(customLang)) return false;
      if (customDuration !== 'any' && tour.durationMinutes !== Number(customDuration)) return false;
      if (customGuests < (tour.minParticipants ?? 1) || customGuests > (tour.maxParticipants ?? 25)) return false;
      if (customBudget && (
        !budgetCurrency ||
        tour.baseCurrency !== budgetCurrency ||
        tour.basePriceMinor > Number(customBudget) * (10 ** CURRENCIES[tour.baseCurrency].minorUnitDigits)
      )) return false;
      return true;
    }),
    [styleTours, customMode, customLang, customDuration, customGuests, customBudget, budgetCurrency],
  );

  const selectedTour = useMemo(
    () => matchingTours.find((tour) => tour.id === customPackageId) ?? null,
    [matchingTours, customPackageId],
  );

  useEffect(() => {
    if (customPackageId && !matchingTours.some((tour) => tour.id === customPackageId)) {
      setCustomPackageId('');
    }
  }, [customPackageId, matchingTours]);

  const activeHub = {
    city: matchedDestination?.city?.name ?? matchedDestination?.name ?? '',
    timezone: matchedDestination?.timezone ?? 'UTC',
  };
  const plannerHubs = useMemo<RealHubPin[]>(() => destinations.flatMap((destination) => {
    const lat = Number(destination.latitude);
    const lon = Number(destination.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [{
      id: destination.id,
      city: destination.city?.name ?? destination.name,
      landmark: destination.name,
      label: destination.name,
      status: 'Live',
      lat,
      lon,
      image: destination.media?.find((asset) => asset.assetType === 'image')?.cdnUrl,
      destSlug: destination.slug,
    }];
  }), [destinations]);

  useEffect(() => {
    if (!customDestSlug && destinations[0]) setCustomDestSlug(destinations[0].slug);
    if (!selectedHubCity && destinations[0]) setSelectedHubCity(destinations[0].city?.name ?? destinations[0].name);
  }, [customDestSlug, destinations, selectedHubCity]);

  const handleSelectPin = (hub: RealHubPin) => {
    setSelectedHubCity(hub.city);
    if (hub.destSlug) {
      setCustomDestSlug(hub.destSlug);
      setCustomPackageId('');
    }
  };

  const handleDestSelectChange = (slug: string) => {
    setCustomDestSlug(slug);
    setCustomPackageId('');
    const found = destinations.find((d) => d.slug === slug);
    setSelectedHubCity(found?.city?.name ?? found?.name ?? '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!languageOptions.some((option) => option.value === customLang)) {
      pushToast({ variant: 'warning', message: 'Select an enabled guide language before continuing.' });
      return;
    }

    if (customDate && customDate < todayIso) {
      pushToast({
        variant: 'warning',
        message: 'Please select today or a future date for your custom tour request.',
      });
      return;
    }

    if (!selectedTour || !matchedDestination) {
      pushToast({ variant: 'warning', message: 'Choose a matching published tour package before continuing.' });
      return;
    }

    const params = new URLSearchParams();
    params.set('packageId', selectedTour.id);
    if (matchedDestination?.slug || customDestSlug) {
      params.set('destination', matchedDestination?.slug ?? customDestSlug);
    }
    params.set('mode', customMode);
    params.set('guests', String(customGuests));
    params.set('lang', customLang);
    if (customDate) params.set('date', customDate);
    if (customName.trim()) params.set('guest', customName.trim());

    const compiledNote = [
      customActivityNote.trim(),
      customStyle !== 'any' ? `Travel style: ${getExperienceLabel(customStyle)}` : '',
      customDuration !== 'any' ? `Preferred duration: ${customDuration} minutes` : '',
      customSeason !== 'any' ? `Preferred season: ${customSeason}` : '',
      customBudget ? `Budget: up to ${customBudget} ${budgetCurrency}` : '',
    ]
      .filter(Boolean)
      .join(' | ');
    if (compiledNote) params.set('activity', compiledNote);

    pushToast({
      variant: 'success',
      message: 'Custom itinerary details prepared — finalize your guide & time slot.',
    });
    router.push(`/bookings/new?${params.toString()}`);
  };

  if (!destinations.length || !tours.length) return null;

  return (
    <section id="world-hubs" className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.05fr,0.95fr]">
        <div className="space-y-4">
          <header className="max-w-2xl pb-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">Bespoke virtual travel</p>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight text-text-primary sm:text-4xl">
              Plan Your Dream Trip With Us
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary">
              Discover personalized virtual journeys with verified local guides, live destination hubs, and packages matched to your travel style.
            </p>
          </header>

          <RealHubMap
            hubs={plannerHubs}
            selectedCity={selectedHubCity}
            onSelectHub={handleSelectPin}
          />

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white">
                  <AppIcon name="mapPin" size={14} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-text-primary">
                    {activeHub.city}
                  </h3>
                  <p className="text-[11px] text-text-muted">
                    Package languages: {selectedTour?.supportedLanguages.join(', ').toUpperCase() ?? 'Select a matching package'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
                  {getClock(activeHub.timezone)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  Published destination
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
              {selectedTour?.title ?? 'Select a package to see its local guide, language, and price details.'}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-border bg-surface p-5 shadow-xl sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Build your itinerary</p>
              <h3 className="mt-1 text-lg font-extrabold text-text-primary">
                Find Your Perfect Trip
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-text-muted">
                Choose your preferences, then select a published package to continue.
              </p>
            </div>
            <span className="rounded-full bg-primary-soft px-3 py-1 font-mono text-[11px] font-bold text-primary">
              {matchingTours.length} match{matchingTours.length === 1 ? '' : 'es'}
            </span>
          </div>

          <div className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-destination">Destination</label>
              <select id="journey-destination" value={customDestSlug} onChange={(e) => handleDestSelectChange(e.target.value)} className="w-full rounded-xl border border-border bg-elevated px-3.5 py-3 text-xs text-text-primary outline-none focus:border-primary">
                {destinations.map((destination) => (
                  <option key={destination.id} value={destination.slug}>
                    {destination.city?.name ?? destination.name} · {destination.country?.name ?? 'Global'}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-style">Travel Style</label>
                <select id="journey-style" value={customStyle} onChange={(e) => { setCustomStyle(e.target.value); setCustomPackageId(''); }} className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                  <option value="any">Any travel style</option>
                  {styleOptions.map((style) => <option key={style} value={style}>{getExperienceLabel(style)}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-duration">Trip Duration</label>
                <select id="journey-duration" value={customDuration} onChange={(e) => { setCustomDuration(e.target.value); setCustomPackageId(''); }} className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                  <option value="any">Any duration</option>
                  {durationOptions.map((duration) => <option key={duration} value={duration}>{duration} minutes</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-season">Travel Season</label>
                <select id="journey-season" value={customSeason} onChange={(e) => {
                  const season = e.target.value as TravelSeason;
                  setCustomSeason(season);
                  if (season !== 'any') setCustomDate(getSeasonPreferredDate(season, Number(matchedDestination?.latitude)));
                }} className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                  <option value="any">Any season</option>
                  <option value="spring">Spring</option>
                  <option value="summer">Summer</option>
                  <option value="autumn">Autumn</option>
                  <option value="winter">Winter</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-budget">Plan Your Budget</label>
                <div className="flex gap-2">
                  <input id="journey-budget" type="number" min="0" step="0.01" value={customBudget} onChange={(e) => { setCustomBudget(e.target.value); setCustomPackageId(''); }} placeholder="No limit" className="min-w-0 flex-1 rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-primary" />
                  <select aria-label="Budget currency" value={budgetCurrency} onChange={(e) => { setBudgetCurrency(e.target.value as CurrencyCode | ''); setCustomPackageId(''); }} className="w-24 rounded-xl border border-border bg-elevated px-2 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                    {budgetCurrencyOptions.length === 0 && <option value="">Currency</option>}
                    {budgetCurrencyOptions.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-date">Preferred Date</label>
                <input id="journey-date" type="date" min={todayIso} value={customDate} onChange={(e) => setCustomDate(e.target.value)} className="w-full rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-text-primary outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-guests">Guests</label>
                <input id="journey-guests" type="number" min={1} max={25} value={customGuests} onChange={(e) => { setCustomGuests(Math.max(1, Math.min(25, Number(e.target.value) || 1))); setCustomPackageId(''); }} className="w-full rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-text-primary outline-none focus:border-primary" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-mode">Session Mode</label>
                <select id="journey-mode" value={customMode} onChange={(e) => { setCustomMode(e.target.value as 'private' | 'family' | 'public'); setCustomPackageId(''); }} className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                  <option value="private">Private</option>
                  <option value="family">Family</option>
                  <option value="public">Group / School</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-language">Guide Language</label>
                <select id="journey-language" value={customLang} onChange={(e) => { setCustomLang(e.target.value); setCustomPackageId(''); }} className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary">
                  {languageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-name">Traveler Name</label>
              <input id="journey-name" type="text" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Enter your name (optional)" className="w-full rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-primary" />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-text-secondary" htmlFor="journey-package">Choose a Matching Package</label>
              <select id="journey-package" value={customPackageId} onChange={(e) => setCustomPackageId(e.target.value)} className="w-full rounded-xl border border-border bg-elevated px-3.5 py-3 text-xs text-text-primary outline-none focus:border-primary">
                <option value="">{matchingTours.length ? 'Select a published package' : 'No packages match these preferences'}</option>
                {matchingTours.map((tour) => <option key={tour.id} value={tour.id}>{tour.title} · {tour.durationMinutes} min · {formatPrice(tour.basePriceMinor, tour.baseCurrency)}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-text-secondary" htmlFor="journey-notes">Additional Information</label>
              <textarea id="journey-notes" rows={3} value={customActivityNote} onChange={(e) => setCustomActivityNote(e.target.value)} placeholder="Share any interests, accessibility needs, or special requests." className="w-full rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-primary" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-primary-soft px-4 py-3 text-xs">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-primary">{selectedTour ? 'Selected package' : 'Select a package'}</span>
                <span className="text-text-secondary">{selectedTour ? `${selectedTour.durationMinutes} min · ${customMode.toUpperCase()} · ${customGuests} guest(s)` : `${activeHub.city || 'Destination'} · ${customGuests} guest(s)`}</span>
              </div>
              <span className="font-mono text-base font-extrabold text-primary tabular-nums">
                {selectedTour ? formatPrice(selectedTour.basePriceMinor, selectedTour.baseCurrency) : 'Choose package'}
              </span>
            </div>

            <button type="submit" disabled={!selectedTour} className="w-full rounded-xl bg-primary py-3 text-xs font-bold text-white shadow-md transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">
              Find My Perfect Trip <AppIcon name="arrowRight" size={14} className="ml-1 inline" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
