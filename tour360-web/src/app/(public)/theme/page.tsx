'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useForm } from 'react-hook-form';
import { ExplorationBarChart, KpiMetricTile, ProgressMetricBars, SpendingBreakdownDonut, BarDatum } from '@/components/charts/CustomerCharts';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { CustomerDataTableCard, FilterTab, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { ACTIVITY_DATA, BRAND_SWATCHES, DEMO_ROWS, DemoBookingRow, ICON_CATALOG, STATUS_KEYS, SURFACE_SWATCHES, ThemePlaygroundFormValues } from '@/features/theme/themeShowcaseData';

export default function ThemeShowcasePage() {
  const { theme, setTheme } = useTheme();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const addItem = useCartStore((s) => s.addItem);

  const [selectedPill, setSelectedPill] = useState<string>('All');
  const [iconQuery, setIconQuery] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);

  // Interactive Form Controls State
  const [spatialAudio, setSpatialAudio] = useState(true);
  const [linkedCraftsOptIn, setLinkedCraftsOptIn] = useState(true);
  const [sessionMode, setSessionMode] = useState<'live360' | 'webxr' | 'hybrid'>('live360');
  const [travelers, setTravelers] = useState(3);
  const [travelDate, setTravelDate] = useState('2026-12-20');
  const [notesValue, setNotesValue] = useState(
    'Sunrise commentary with local marble artisan stopover.',
  );

  // Modals State
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<DemoBookingRow>(DEMO_ROWS[0]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmVariant, setConfirmVariant] = useState<'primary' | 'danger' | 'warning'>('primary');

  // Table State
  const [tableTab, setTableTab] = useState('all');
  const [tableSearch, setTableSearch] = useState('');
  const [tablePage, setTablePage] = useState(1);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ThemePlaygroundFormValues>({
    defaultValues: {
      travelerName: 'Aarav Mehta',
      email: 'aarav.explorer@tour360.app',
      hub: 'agra',
    },
  });

  const copyToken = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      pushToast({
        variant: 'success',
        title: 'Token Copied',
        message: `${label} (${value}) copied to clipboard.`,
      });
    } catch {
      pushToast({
        variant: 'info',
        title: label,
        message: `Value: ${value}`,
      });
    }
  };

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    if (!q) return ICON_CATALOG;
    return ICON_CATALOG.filter((name) => name.toLowerCase().includes(q));
  }, [iconQuery]);

  const filteredRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return DEMO_ROWS.filter((row) => {
      if (tableTab === 'confirmed' && row.status !== 'confirmed' && row.status !== 'live') {
        return false;
      }
      if (
        tableTab === 'in_progress' &&
        row.status !== 'in_progress' &&
        row.status !== 'branch_quoted'
      ) {
        return false;
      }
      if (
        tableTab === 'attention' &&
        row.status !== 'pending_approval' &&
        row.status !== 'escalated'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.reference.toLowerCase().includes(q) ||
        row.destination.toLowerCase().includes(q) ||
        row.city.toLowerCase().includes(q)
      );
    });
  }, [tableSearch, tableTab]);

  const paginatedRows = useMemo(() => paginateRows(filteredRows, tablePage, 4), [filteredRows, tablePage]);

  const tableTabs: FilterTab[] = [
    { key: 'all', label: 'All Expeditions', badgeCount: DEMO_ROWS.length },
    {
      key: 'confirmed',
      label: 'Confirmed & Live',
      badgeCount: DEMO_ROWS.filter((r) => r.status === 'confirmed' || r.status === 'live').length,
    },
    {
      key: 'in_progress',
      label: 'In Progress',
      badgeCount: DEMO_ROWS.filter(
        (r) => r.status === 'in_progress' || r.status === 'branch_quoted',
      ).length,
    },
    {
      key: 'attention',
      label: 'Needs Attention',
      badgeCount: DEMO_ROWS.filter(
        (r) => r.status === 'pending_approval' || r.status === 'escalated',
      ).length,
    },
  ];

  const onFormSubmit = (data: ThemePlaygroundFormValues) => {
    pushToast({
      variant: 'success',
      title: 'Journey Form Validated',
      message: `Prepared ${sessionMode.toUpperCase()} preview for ${data.travelerName} (${travelers} travelers on ${travelDate}).`,
    });
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-text-primary">
      {/* Top Emerald Theme Showcase Banner */}
      <section className="border-b border-border bg-elevated">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-on-primary shadow-sm">
                <span className="h-2 w-2 rounded-full bg-on-primary" />
                Tour360 Design System Â· Primary #00B218
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary sm:text-5xl">
                Emerald Nature UI &amp; Component Showcase
              </h1>
              <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
                Every Tour360 color token, button, form input, badge, modal, toast, card, SVG chart,
                and interactive data table rendered live with the <code className="rounded bg-primary-soft px-1.5 py-0.5 font-mono text-xs font-bold text-text-primary">#00B218</code>{' '}
                primary theme across Light &amp; Dark modes.
              </p>
            </div>

            {/* Live Mode & Localization Controls */}
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Live Surface Preview
                </span>
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-text-primary">
                  #00B218
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    theme !== 'dark'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'border border-border bg-canvas text-text-secondary hover:border-primary'
                  }`}
                >
                  <AppIcon name="sun" size={14} />
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    theme === 'dark'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'border border-border bg-canvas text-text-secondary hover:border-primary'
                  }`}
                >
                  <AppIcon name="moon" size={14} />
                  Dark Mode
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                <ThemeSwitcher />
                <LanguageSwitcher />
                <CurrencySwitcher />
                <Link
                  href="/"
                  className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <span>Home</span>
                  <AppIcon name="arrowRight" size={13} />
                </Link>
              </div>
            </div>
          </div>

          {/* Section Quick Navigation Pills */}
          <nav
            aria-label="Theme showcase sections"
            className="mt-7 flex items-center gap-2 overflow-x-auto pb-1"
          >
            {[
              { id: 'tokens', label: '1. Color Tokens' },
              { id: 'typography', label: '2. Typography' },
              { id: 'controls', label: '3. Buttons & Icons' },
              { id: 'forms', label: '4. Forms & Inputs' },
              { id: 'feedback', label: '5. Toasts & Modals' },
              { id: 'cards', label: '6. Cards & Media' },
              { id: 'charts', label: '7. Charts & KPI' },
              { id: 'table', label: '8. Data Table' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="shrink-0 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-bold text-text-secondary transition hover:border-primary hover:text-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6 lg:px-8">
        {/* 1. COLOR TOKENS & CONTRAST */}
        <section id="tokens" className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
                01 Â· Palette Architecture
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
                Brand, Surface &amp; Semantic Tokens
              </h2>
            </div>
            <p className="text-xs text-text-muted">Click any swatch card to copy its hex value</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BRAND_SWATCHES.map((swatch) => (
              <button
                key={swatch.token}
                type="button"
                onClick={() => copyToken(swatch.lightHex, swatch.name)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary"
              >
                <div className={`flex h-20 w-full items-end justify-between p-4 ${swatch.previewCls}`}>
                  <span className={`font-mono text-xs font-bold ${swatch.textCls ?? 'text-text-primary'}`}>
                    {swatch.token}
                  </span>
                  <span className={`rounded-full bg-black/15 px-2.5 py-0.5 font-mono text-[11px] font-bold ${swatch.textCls ?? 'text-text-primary'}`}>
                    {swatch.lightHex}
                  </span>
                </div>
                <div className="space-y-1 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-text-primary">{swatch.name}</h3>
                    <span className="font-mono text-[11px] text-text-muted">Dark: {swatch.darkHex}</span>
                  </div>
                  <p className="text-xs text-text-secondary">{swatch.usage}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Surfaces + Semantic Alerts */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SURFACE_SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
              >
                <div className={`mb-3 h-12 w-full rounded-xl ${swatch.previewCls}`} />
                <p className="text-xs font-extrabold text-text-primary">{swatch.name}</p>
                <p className="mt-0.5 font-mono text-[11px] text-text-muted">
                  {swatch.lightHex} Â· Dark {swatch.darkHex}
                </p>
                <p className="mt-1 text-[11px] text-text-secondary">{swatch.usage}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 2. TYPOGRAPHY & SECTION HEADING */}
        <section id="typography" className="scroll-mt-24 space-y-6">
          <SectionHeading
            watermark="EMERALD"
            title="SectionHeading & Typography Scale"
            subtitle="Display watermarks paired with crisp emerald-anchored headings, body hierarchy, and monospace tabular numerals."
          />

          <div className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-sm lg:grid-cols-2">
            <div className="space-y-5">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase text-primary">
                  Display Headline Â· font-display font-extrabold
                </span>
                <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-text-primary">
                  Explore Living Worlds in 360Â°
                </p>
              </div>
              <div>
                <span className="font-mono text-[11px] font-bold uppercase text-primary">
                  Section H2 Â· 28px Bold
                </span>
                <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-text-primary">
                  Handcrafted Local Keepsakes Linked to Every Place
                </h3>
              </div>
              <div>
                <span className="font-mono text-[11px] font-bold uppercase text-primary">
                  Body Copy Â· 14pxâ€“16px
                </span>
                <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                  Step inside sunrise heritage courtyards, misty bamboo groves, and coastal lagoons
                  guided live by verified local historians â€” then bring home regional artisan goods.
                </p>
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-border bg-elevated p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                Numeric, Code &amp; Contrast Pairings
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface p-3.5">
                  <p className="text-[11px] font-semibold text-text-muted">Tabular Numerals</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-text-primary tabular-nums">
                    $1,248.50
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3.5">
                  <p className="text-[11px] font-semibold text-text-muted">Live Viewer Metric</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-primary tabular-nums">
                    98.4% HD
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-primary p-4 text-on-primary">
                <AppIcon name="shieldCheck" size={20} />
                <div>
                  <p className="text-xs font-extrabold">White Ink Contrast (#FFFFFF on #00B218)</p>
                  <p className="text-[11px] opacity-95">
                    Crisp white text and icons across #00B218 buttons, pills, and map pins.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. BUTTONS, PILLS, STATUS BADGES & ICONS */}
        <section id="controls" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              03 Â· Interactive Primitives
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              Buttons, Filter Pills, StatusBadges &amp; Icons
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Buttons & Pills */}
            <div className="space-y-6 rounded-3xl border border-border bg-surface p-6 shadow-sm">
              <div>
                <h3 className="text-sm font-extrabold text-text-primary">Button Variants</h3>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({ variant: 'success', message: 'Primary #10C327 CTA clicked!' })
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-extrabold text-on-primary shadow-sm transition hover:bg-primary-hover"
                  >
                    <AppIcon name="compass" size={15} />
                    Explore 360Â° Now
                  </button>

                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-5 py-2.5 text-xs font-extrabold text-text-primary transition hover:border hover:border-primary"
                  >
                    <AppIcon name="sparkles" size={15} className="text-primary" />
                    Soft Mint Action
                  </button>

                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-canvas px-5 py-2.5 text-xs font-bold text-text-primary transition hover:border-primary hover:text-primary"
                  >
                    Outline Button
                  </button>

                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent transition hover:opacity-90"
                  >
                    Contrast Accent
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLoadingDemo(true);
                      setTimeout(() => setLoadingDemo(false), 1400);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-primary bg-surface px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-primary-soft"
                  >
                    {loadingDemo ? 'Syncing Hub...' : 'Simulate Loading'}
                  </button>

                  <button
                    type="button"
                    disabled
                    className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-elevated px-5 py-2.5 text-xs font-bold text-text-muted opacity-60"
                  >
                    Disabled State
                  </button>
                </div>
              </div>

              <div className="border-t border-border pt-5">
                <h3 className="text-sm font-extrabold text-text-primary">Category Filter Pills</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['All', 'Mountains', 'Sea & Islands', 'Heritage 360Â°', 'Artisan Crafts'].map(
                    (cat) => {
                      const active = selectedPill === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedPill(cat)}
                          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'bg-primary text-on-primary shadow-sm'
                              : 'border border-border bg-elevated text-text-secondary hover:border-primary hover:text-primary'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="border-t border-border pt-5">
                <h3 className="text-sm font-extrabold text-text-primary">
                  Workflow StatusBadge Matrix
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {STATUS_KEYS.map((status) => (
                    <StatusBadge key={status} status={status} />
                  ))}
                </div>
              </div>
            </div>

            {/* AppIcon Searchable Grid */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-text-primary">
                    AppIcon Set ({filteredIcons.length})
                  </h3>
                  <p className="text-xs text-text-muted">Unified Lucide icon wrappers</p>
                </div>
                <input
                  type="search"
                  value={iconQuery}
                  onChange={(e) => setIconQuery(e.target.value)}
                  placeholder="Filter icons..."
                  className="w-44 rounded-xl border border-border bg-canvas px-3 py-1.5 text-xs text-text-primary outline-none transition focus:border-primary"
                />
              </div>

              <div className="mt-4 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
                {filteredIcons.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => copyToken(name, 'Icon Name')}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-elevated p-2.5 text-text-secondary transition hover:border-primary hover:bg-primary-soft hover:text-primary"
                  >
                    <AppIcon name={name} size={18} />
                    <span className="w-full truncate text-center font-mono text-[10px]">
                      {name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE FORMS & INPUT CONTROLS */}
        <section id="forms" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              04 Â· Form Controls &amp; Pickers
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              React Hook Form Fields, Steppers &amp; Toggles
            </h2>
          </div>

          <form
            onSubmit={handleSubmit(onFormSubmit)}
            className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-sm lg:grid-cols-[1.2fr_0.8fr]"
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInputField
                  label="Traveler Full Name"
                  required
                  registration={register('travelerName', { required: 'Name is required' })}
                  error={errors.travelerName}
                  placeholder="e.g. Maya Patel"
                />
                <TextInputField
                  label="Confirmation Email"
                  type="email"
                  required
                  registration={register('email', { required: 'Valid email is required' })}
                  error={errors.email}
                  placeholder="explorer@tour360.app"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Regional Exploration Hub"
                  required
                  registration={register('hub')}
                  options={[
                    { value: 'agra', label: 'Agra Â· Taj Mahal & Marble Guilds' },
                    { value: 'kyoto', label: 'Kyoto Â· Arashiyama Bamboo Trails' },
                    { value: 'rome', label: 'Rome Â· Colosseum & Travertine' },
                    { value: 'jaipur', label: 'Jaipur Â· Hawa Mahal & Blockprint' },
                  ]}
                  helperText="Selects your live local camera host"
                />

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Preferred Session Date
                  </label>
                  <input
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Custom Guide Instructions
                </label>
                <textarea
                  rows={3}
                  value={notesValue}
                  onChange={(e) => setNotesValue(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
                />
              </div>
            </div>

            {/* Right Interactive Toggles & Stepper Panel */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-elevated p-5">
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-text-secondary">
                    Stream Format Selector
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      { id: 'live360', label: 'Live 360Â°' },
                      { id: 'webxr', label: 'WebXR VR' },
                      { id: 'hybrid', label: '2D + Bag' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSessionMode(opt.id as 'live360' | 'webxr' | 'hybrid')}
                        className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                          sessionMode === opt.id
                            ? 'bg-primary text-on-primary shadow-sm'
                            : 'border border-border bg-surface text-text-secondary hover:border-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3.5">
                  <div>
                    <p className="text-xs font-bold text-text-primary">Explorer Passes</p>
                    <p className="text-[11px] text-text-muted">Private group guest slots</p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-border bg-elevated p-1">
                    <button
                      type="button"
                      onClick={() => setTravelers((n) => Math.max(1, n - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-xs font-bold text-text-primary hover:bg-primary hover:text-on-primary"
                    >
                      âˆ’
                    </button>
                    <span className="w-6 text-center font-mono text-xs font-extrabold tabular-nums">
                      {travelers}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTravelers((n) => Math.min(12, n + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-xs font-bold text-text-primary hover:bg-primary hover:text-on-primary"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Emerald Toggle Switch */}
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface p-3.5">
                  <div>
                    <p className="text-xs font-bold text-text-primary">Binaural 3D Spatial Audio</p>
                    <p className="text-[11px] text-text-muted">Enable live ambient acoustics</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={spatialAudio}
                    onClick={() => setSpatialAudio((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                      spatialAudio ? 'bg-primary' : 'bg-border'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                        spatialAudio ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>

                {/* Checkbox */}
                <label className="flex cursor-pointer items-center gap-3 text-xs font-semibold text-text-secondary">
                  <input
                    type="checkbox"
                    checked={linkedCraftsOptIn}
                    onChange={(e) => setLinkedCraftsOptIn(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#00B218]"
                  />
                  <span>Include place-linked artisan craft recommendations</span>
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-xs font-extrabold text-on-primary shadow-sm transition hover:bg-primary-hover"
              >
                <AppIcon name="send" size={15} />
                Validate &amp; Preview Toast
              </button>
            </div>
          </form>
        </section>

        {/* 5. FEEDBACK, TOASTS, ALERTS & MODALS */}
        <section id="feedback" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              05 Â· Feedback, Alerts &amp; Modals
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              Live Toast Stack, Alert Banners &amp; Dialog Layers
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Inline Alerts + Live Toast Triggers */}
            <div className="space-y-3 rounded-3xl border border-border bg-surface p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-text-primary">Trigger Live Toasts</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      variant: 'success',
                      title: '360Â° Slot Reserved',
                      message: 'Your sunrise camera feed with Taj Heritage Guide is locked.',
                    })
                  }
                  className="rounded-full bg-success px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  Trigger Success Toast
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      variant: 'info',
                      title: 'Escrow Rate Synced',
                      message: 'Multi-currency rates refreshed for INR / USD / EUR.',
                    })
                  }
                  className="rounded-full bg-sky-accent px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
                >
                  Trigger Info Toast
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      variant: 'warning',
                      title: 'Low Bandwidth Fallback',
                      message: 'Switched stream bitrate smoothly to preserve 60fps orbit.',
                    })
                  }
                  className="rounded-full bg-warning px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  Trigger Warning Toast
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      variant: 'error',
                      title: 'Payment Hold Notice',
                      message: 'Card issuer verification required before craft dispatch.',
                    })
                  }
                  className="rounded-full bg-danger px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  Trigger Error Toast
                </button>
              </div>

              <div className="mt-4 space-y-2.5 pt-3">
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-primary-soft p-3.5">
                  <AppIcon name="checkCircle" size={18} className="mt-0.5 shrink-0 text-primary" />
                  <div className="text-xs">
                    <p className="font-extrabold text-text-primary">Emerald Primary Callout</p>
                    <p className="text-text-secondary">
                      Harmonized soft mint surface paired with #10C327 confirmation iconography.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-warning-bg p-3.5">
                  <AppIcon name="alertTriangle" size={18} className="mt-0.5 shrink-0 text-warning" />
                  <div className="text-xs">
                    <p className="font-extrabold text-warning">Headset Calibration Reminder</p>
                    <p className="text-text-secondary">
                      WebXR room-scale bounds optional for seated 360Â° sightseeing mode.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Dialog Launchers */}
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border bg-surface p-6 shadow-sm">
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-text-primary">
                  Interactive Dialog &amp; DetailGrid Showcase
                </h3>
                <p className="text-xs leading-relaxed text-text-secondary">
                  Open Tour360&apos;s responsive focus-trapped dialogs styled with the emerald palette
                  and keyboard-accessible Escape / Tab handling.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBooking(DEMO_ROWS[0]);
                    setDetailDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-extrabold text-on-primary shadow-sm transition hover:bg-primary-hover"
                >
                  <AppIcon name="eye" size={15} />
                  Open ResponsiveDialog
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmVariant('primary');
                    setConfirmOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-elevated px-5 py-2.5 text-xs font-bold text-text-primary transition hover:border-primary"
                >
                  <AppIcon name="checkCircle" size={15} className="text-primary" />
                  Confirm Dialog (Primary)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmVariant('danger');
                    setConfirmOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-danger-bg px-5 py-2.5 text-xs font-bold text-danger transition hover:opacity-90"
                >
                  <AppIcon name="trash" size={15} />
                  Confirm Dialog (Danger)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 6. CARDS & MEDIA SHOWCASE */}
        <section id="cards" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              06 Â· Domain Cards
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              Destination View Card, Package Card &amp; Place-Linked Craft Card
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {siteConfig?.features.destinationDiscovery && (
            <>
            {/* 1. Destination Card with Bottom Gradient Scrim */}
            <article className="group relative h-[380px] overflow-hidden rounded-3xl border border-border shadow-md">
              <img
                src="/images/dest-taj-mahal.jpg"
                alt="Taj Mahal Courtyard"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

              <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-on-primary shadow">
                  <span className="h-1.5 w-1.5 rounded-full bg-on-primary" />
                  {siteConfig.features.live360 ? 'LIVE 360Â° HUB' : 'FEATURED DESTINATION'}
                </span>
                <span className="rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-white">
                  â˜… 4.96
                </span>
              </div>

              <div className="absolute inset-x-5 bottom-5 space-y-2.5 text-white">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <AppIcon name="mapPin" size={13} />
                  <span>Agra, India Â· Morning Light</span>
                </div>
                <h3 className="font-display text-2xl font-extrabold leading-tight">
                  Taj Mahal Marble Courtyard
                </h3>
                <p className="text-xs text-slate-200">
                  Explore the heritage and stories of this landmark.
                </p>
                <div className="flex items-center justify-between pt-1">
                  {siteConfig?.features.tourBookings && siteConfig.features.live360 ? (
                    <span className="font-mono text-sm font-extrabold tabular-nums">From $29</span>
                  ) : (
                    <span className="text-xs font-semibold">Destination story</span>
                  )}
                  <Link
                    href="/destinations/taj-mahal-agra"
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
                  >
                    <span>{siteConfig.features.live360 ? 'Load in 360Â°' : 'Explore Destination'}</span>
                    <AppIcon name="arrowRight" size={13} />
                  </Link>
                </div>
              </div>
            </article>
            </>
            )}

            {siteConfig?.features.tourBookings && siteConfig.features.webxrVr && (
            <>
            {/* 2. Virtual Tour Package Card */}
            <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface shadow-sm transition hover:border-primary">
              <div>
                <div className="relative h-48 overflow-hidden">
                  <img
                    src="/images/dest-kyoto.jpg"
                    alt="Kyoto Bamboo Trail"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-on-primary shadow-sm">
                    Top Emerald Pick
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <AppIcon name="mountain" size={14} />
                      Nature &amp; Sanctuary
                    </span>
                    <span className="font-mono font-bold">45 min Â· 8K VR</span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-text-primary">
                    Kyoto Arashiyama Morning Zen Walk
                  </h3>
                  <ul className="space-y-1.5 text-xs text-text-secondary">
                    <li className="flex items-center gap-2">
                      <AppIcon name="checkCircle" size={14} className="text-primary" />
                      <span>Live bilingual heritage guide</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <AppIcon name="checkCircle" size={14} className="text-primary" />
                      <span>Private family pass up to 6 screens</span>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border bg-elevated px-5 py-3.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-text-muted">
                    Per Session
                  </span>
                  <span className="font-mono text-lg font-extrabold text-text-primary tabular-nums">
                    $48.00
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      variant: 'success',
                      title: 'Package Selected',
                      message: 'Kyoto Zen Walk added to your custom builder.',
                    })
                  }
                  className="rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
                >
                  Book 360Â° Slot
                </button>
              </div>
            </article>
            </>
            )}

            {siteConfig?.features.marketplace && (
            <>
            {/* 3. Place-Linked Artisan Craft Card */}
            <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface shadow-sm transition hover:border-primary">
              <div>
                <div className="relative h-48 overflow-hidden">
                  <img
                    src="/images/craft-marble.jpg"
                    alt="Pietra Dura Inlay Keepsake"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-bold text-emerald-300">
                    <AppIcon name="store" size={12} />
                    Linked to Agra Hub
                  </span>
                </div>
                <div className="space-y-2.5 p-5">
                  <span className="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-text-primary">
                    Hand-Carved Makrana Marble
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-text-primary">
                    Pietra Dura Floral Jewellery Box
                  </h3>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Inlaid with natural malachite and lapis gemstones directly in the Taj Ganj
                    artisan quarter.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border bg-elevated px-5 py-3.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-text-muted">
                    Escrowed Craft
                  </span>
                  <span className="font-mono text-lg font-extrabold text-text-primary tabular-nums">
                    $84.00
                  </span>
                </div>
                {siteConfig.features.productSales && <button
                  type="button"
                  onClick={() => {
                    if (!siteConfig.features.productSales) return;
                    addItem({
                      productId: 'theme-demo-marble-box',
                      variantId: 'default',
                      title: 'Pietra Dura Floral Jewellery Box',
                      qty: 1,
                      unitPriceMinor: 8400,
                      currency: 'USD',
                    });
                    pushToast({
                      variant: 'success',
                      title: 'Added to Tour360 Bag',
                      message: 'Pietra Dura Jewellery Box added to cart.',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
                >
                  <AppIcon name="shoppingCart" size={14} />
                  Add to Bag
                </button>}
              </div>
            </article>
            </>
            )}
          </div>
        </section>

        {/* 7. CHARTS & KPI TILES */}
        <section id="charts" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              07 Â· Telemetry &amp; Analytics
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              KPI Tiles, Activity Graph, Spend Donut &amp; Progress Bars
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiMetricTile
              title="Live 360Â° Sessions"
              value="142"
              subtext="+24% vs last quarter"
              icon="video360"
              tone="blue"
            />
            <KpiMetricTile
              title="WebXR Immersive Hours"
              value="76.5h"
              subtext="Zero-latency spatial feed"
              icon="vrHeadset"
              tone="sky"
            />
            <KpiMetricTile
              title="Linked Craft Orders"
              value="38"
              subtext="100% escrow protected"
              icon="package"
              tone="emerald"
            />
            <KpiMetricTile
              title="Explorer Loyalty Score"
              value="4,890"
              subtext="Emerald Tier Unlocked"
              icon="award"
              tone="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ExplorationBarChart data={ACTIVITY_DATA} />
            <SpendingBreakdownDonut
              toursMinor={68000}
              ordersMinor={32000}
              toursLabel="$680.00"
              ordersLabel="$320.00"
              totalFormatted="$1,000.00"
            />
            <ProgressMetricBars
              title="Regional Hub Readiness"
              items={[
                { label: 'South Asia Heritage Hubs', valueLabel: '94%', percent: 94, tone: 'blue' },
                { label: 'East Asia Zen Sanctuaries', valueLabel: '88%', percent: 88, tone: 'emerald' },
                { label: 'Mediterranean Coastal 360Â°', valueLabel: '76%', percent: 76, tone: 'blue' },
                { label: 'Alpine Live Weather Feeds', valueLabel: '64%', percent: 64, tone: 'amber' },
              ]}
            />
          </div>
        </section>

        {/* 8. COMPLETE INTERACTIVE DATA TABLE WITH 3-DOT ACTION MENU */}
        <section id="table" className="scroll-mt-24 space-y-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              08 Â· Tabular Workflows
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">
              CustomerDataTableCard with Tabs, Search, StatusBadge &amp; â‹® Row Actions
            </h2>
          </div>

          <CustomerDataTableCard
            title="Live Expeditions & Bookings Ledger"
            subtitle="Filter by workflow tab, search hubs, inspect DetailGrid snapshots, or trigger row actions."
            tabs={tableTabs}
            activeTab={tableTab}
            onTabChange={(k) => {
              setTableTab(k);
              setTablePage(1);
            }}
            searchValue={tableSearch}
            onSearchChange={(val) => {
              setTableSearch(val);
              setTablePage(1);
            }}
            searchPlaceholder="Search ref, destination, or city..."
            onReset={() => {
              setTableTab('all');
              setTableSearch('');
              setTablePage(1);
            }}
            page={tablePage}
            pageSize={4}
            totalItems={filteredRows.length}
            onPageChange={setTablePage}
            headerAction={
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    variant: 'info',
                    message: 'Exported emerald theme ledger CSV.',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"
              >
                <AppIcon name="plus" size={14} />
                New Booking
              </button>
            }
          >
            <table className="min-w-full divide-y divide-border text-left text-xs">
              <thead className="bg-elevated text-[11px] font-bold uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Destination</th>
                  <th className="px-5 py-3">Format</th>
                  <th className="px-5 py-3">Schedule</th>
                  <th className="px-5 py-3">Guests</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {paginatedRows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-elevated">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-primary">
                      {row.reference}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-text-primary">{row.destination}</p>
                      <p className="text-[11px] text-text-muted">{row.city}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-text-secondary">
                      {row.format}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-text-secondary">{row.date}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold tabular-nums">
                      {row.guests}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-text-primary tabular-nums">
                      {row.amount}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <RowActionMenu
                        actions={[
                          {
                            label: 'Inspect Snapshot',
                            icon: 'eye',
                            onClick: () => {
                              setSelectedBooking(row);
                              setDetailDialogOpen(true);
                            },
                          },
                          {
                            label: 'Approve & Launch 360Â°',
                            icon: 'video360',
                            variant: 'success',
                            onClick: () =>
                              pushToast({
                                variant: 'success',
                                title: 'Session Ready',
                                message: `${row.reference} (${row.destination}) launched.`,
                              }),
                          },
                          {
                            label: 'Cancel Booking',
                            icon: 'trash',
                            variant: 'danger',
                            onClick: () => {
                              setSelectedBooking(row);
                              setConfirmVariant('danger');
                              setConfirmOpen(true);
                            },
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
                {paginatedRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-xs text-text-muted">
                      No matching demo expeditions. Click Reset to restore rows.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CustomerDataTableCard>
        </section>
      </main>

      {/* DetailGrid ResponsiveDialog */}
      <ResponsiveDialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        title={`Expedition Snapshot Â· ${selectedBooking.reference}`}
        subtitle={`${selectedBooking.destination} â€” ${selectedBooking.city}`}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDetailDialogOpen(false)}
              className="rounded-full border border-border bg-canvas px-4 py-2 text-xs font-bold text-text-secondary hover:border-primary"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setDetailDialogOpen(false);
                pushToast({
                  variant: 'success',
                  message: `Opened ${selectedBooking.reference} stream channel.`,
                });
              }}
              className="rounded-full bg-primary px-5 py-2 text-xs font-extrabold text-on-primary hover:bg-primary-hover"
            >
              Enter 360Â° Room
            </button>
          </div>
        }
      >
        <DetailGrid
          fields={[
            { label: 'Booking Ref', value: selectedBooking.reference, mono: true },
            { label: 'Status', value: <StatusBadge status={selectedBooking.status} /> },
            { label: 'Destination', value: selectedBooking.destination },
            { label: 'Regional Hub', value: selectedBooking.city },
            { label: 'Stream Format', value: selectedBooking.format },
            { label: 'Scheduled Slot', value: selectedBooking.date },
            { label: 'Guest Passes', value: `${selectedBooking.guests} screens` },
            { label: 'Total Amount', value: selectedBooking.amount, mono: true },
          ]}
          rawData={selectedBooking}
        />
      </ResponsiveDialog>

      {/* ConfirmDialog Showcase */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={(note) => {
          setConfirmOpen(false);
          pushToast({
            variant: confirmVariant === 'danger' ? 'warning' : 'success',
            title: confirmVariant === 'danger' ? 'Cancellation Confirmed' : 'Action Confirmed',
            message: note
              ? `Recorded for ${selectedBooking.reference}: "${note}"`
              : `Processed ${selectedBooking.reference} successfully.`,
          });
        }}
        title={
          confirmVariant === 'danger'
            ? `Cancel ${selectedBooking.reference}?`
            : `Confirm ${selectedBooking.reference} Slot?`
        }
        description={
          confirmVariant === 'danger'
            ? 'This tests the danger variant and required audit note input inside ConfirmDialog.'
            : 'Locks the primary #10C327 confirmation state and notifies the local branch guide.'
        }
        confirmLabel={confirmVariant === 'danger' ? 'Cancel Expedition' : 'Lock 360Â° Slot'}
        variant={confirmVariant}
        requireNote={confirmVariant === 'danger'}
        noteLabel="Reason for cancellation"
        notePlaceholder="e.g. Rescheduling for next sunrise slot"
      />
    </div>
  );
}
