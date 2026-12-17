'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { AppButton } from '@/components/ui/AppButton';
import type { ThemePlaygroundFormValues } from '../themeShowcaseData';

export function ThemeFormsSection({
  onValidated,
}: {
  onValidated: (message: string) => void;
}) {
  const [spatialAudio, setSpatialAudio] = useState(true);
  const [linkedCraftsOptIn, setLinkedCraftsOptIn] = useState(true);
  const [sessionMode, setSessionMode] = useState<'live360' | 'webxr' | 'hybrid'>('live360');
  const [travelers, setTravelers] = useState(3);
  const [travelDate, setTravelDate] = useState('2026-12-20');
  const [notesValue, setNotesValue] = useState('Sunrise commentary with local marble artisan stopover.');

  const { register, handleSubmit, formState: { errors } } = useForm<ThemePlaygroundFormValues>({
    defaultValues: { travelerName: 'Aarav Mehta', email: 'aarav.explorer@tour360.app', hub: 'agra' },
  });

  const onSubmit = (data: ThemePlaygroundFormValues) => {
    onValidated(`Prepared ${sessionMode.toUpperCase()} preview for ${data.travelerName} (${travelers} travelers on ${travelDate}).`);
  };

  return (
    <section id="forms" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-primary">04 · Form Controls &amp; Pickers</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">React Hook Form Fields, Steppers &amp; Toggles</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-sm lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInputField label="Traveler Full Name" required registration={register('travelerName', { required: 'Name is required' })} error={errors.travelerName} placeholder="e.g. Maya Patel" />
            <TextInputField label="Confirmation Email" type="email" required registration={register('email', { required: 'Valid email is required' })} error={errors.email} placeholder="explorer@tour360.app" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Regional Exploration Hub"
              required
              registration={register('hub')}
              options={[
                { value: 'agra', label: 'Agra · Taj Mahal & Marble Guilds' },
                { value: 'kyoto', label: 'Kyoto · Arashiyama Bamboo Trails' },
                { value: 'rome', label: 'Rome · Colosseum & Travertine' },
                { value: 'jaipur', label: 'Jaipur · Hawa Mahal & Blockprint' },
              ]}
              helperText="Selects your live local camera host"
            />
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Preferred Session Date</label>
              <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">Custom Guide Instructions</label>
            <textarea rows={3} value={notesValue} onChange={(e) => setNotesValue(e.target.value)} className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25" />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-elevated p-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-text-secondary">Stream Format Selector</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([{ id: 'live360', label: 'Live 360°' }, { id: 'webxr', label: 'WebXR VR' }, { id: 'hybrid', label: '2D + Bag' }] as const).map((opt) => (
                  <button key={opt.id} type="button" onClick={() => setSessionMode(opt.id)} className={`rounded-xl px-3 py-2 text-xs font-bold transition ${sessionMode === opt.id ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-surface text-text-secondary hover:border-primary'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3.5">
              <div><p className="text-xs font-bold text-text-primary">Explorer Passes</p><p className="text-[11px] text-text-muted">Private group guest slots</p></div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-elevated p-1">
                <button type="button" onClick={() => setTravelers((n) => Math.max(1, n - 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-xs font-bold text-text-primary hover:bg-primary hover:text-on-primary">−</button>
                <span className="w-6 text-center font-mono text-xs font-extrabold tabular-nums">{travelers}</span>
                <button type="button" onClick={() => setTravelers((n) => Math.min(12, n + 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-xs font-bold text-text-primary hover:bg-primary hover:text-on-primary">+</button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface p-3.5">
              <div><p className="text-xs font-bold text-text-primary">Binaural 3D Spatial Audio</p><p className="text-[11px] text-text-muted">Enable live ambient acoustics</p></div>
              <button type="button" role="switch" aria-checked={spatialAudio} onClick={() => setSpatialAudio((v) => !v)} className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${spatialAudio ? 'bg-primary' : 'bg-border'}`}>
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${spatialAudio ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </label>

            <label className="flex cursor-pointer items-center gap-3 text-xs font-semibold text-text-secondary">
              <input type="checkbox" checked={linkedCraftsOptIn} onChange={(e) => setLinkedCraftsOptIn(e.target.checked)} className="h-4 w-4 rounded accent-[#00B218]" />
              <span>Include place-linked artisan craft recommendations</span>
            </label>
          </div>

          <AppButton type="submit" icon="send" className="w-full justify-center py-3">Validate &amp; Preview Toast</AppButton>
        </div>
      </form>
    </section>
  );
}
