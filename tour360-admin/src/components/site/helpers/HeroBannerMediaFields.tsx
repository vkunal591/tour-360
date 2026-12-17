'use client';

import React, { useState } from 'react';
import { HERO_PANORAMA_PRESETS, type HeroBanner } from '@tour360/shared-contracts';

const inputClass =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';

interface HeroBannerMediaFieldsProps {
  draft: HeroBanner;
  uploadingKey: string | null;
  onUpdate: (patch: Partial<HeroBanner>) => void;
  onUploadFile: (bannerId: string, file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => Promise<string | null>;
}

export function HeroBannerMediaFields({
  draft,
  uploadingKey,
  onUpdate,
  onUploadFile,
}: HeroBannerMediaFieldsProps) {
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const handleFile = async (file: File | undefined, target: 'desktopImageUrl' | 'mobileImageUrl') => {
    if (!file) return;
    const cdnUrl = await onUploadFile(draft.id, file, target);
    if (cdnUrl) {
      onUpdate({
        [target]: cdnUrl,
        ...(target === 'desktopImageUrl' && !draft.altText.trim()
          ? { altText: file.name.replace(/\.[^.]+$/, '') }
          : {}),
      });
    }
  };

  const applyPreset = (presetId: string) => {
    const preset = HERO_PANORAMA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdate({
      desktopImageUrl: preset.imageUrl,
      altText: draft.altText.trim() || preset.altText,
      defaultYaw: preset.defaultYaw,
      defaultPitch: preset.defaultPitch,
      ...(draft.name.trim() ? {} : { name: preset.label, eyebrow: preset.eyebrow, title: preset.headline, subtitle: preset.subtitle }),
      ...(draft.primaryCta ? {} : { primaryCta: preset.primaryCta }),
      ...(draft.secondaryCta ? {} : { secondaryCta: preset.secondaryCta }),
      ...(draft.hotspots.length === 0 ? { hotspots: preset.hotspots.map((h) => ({ ...h })) } : {}),
    });
  };

  const ratio = dims && dims.h > 0 ? dims.w / dims.h : 0;
  const isEquirectangular = ratio >= 1.85 && ratio <= 2.15;

  return (
    <>
      <div className="rounded-lg border border-border p-3 md:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-text-secondary">
            Built-in 360° panorama library
          </span>
          <span className="text-[11px] text-text-muted">One-click 2:1 equirectangular presets</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {HERO_PANORAMA_PRESETS.map((preset) => {
            const active = draft.desktopImageUrl === preset.imageUrl;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-border bg-canvas text-text-secondary hover:border-primary hover:text-primary'
                }`}
              >
                {preset.label} 360°
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-border p-3 md:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-text-secondary">
            Desktop 360° panorama * (2:1 equirectangular recommended)
          </label>
          {dims && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                isEquirectangular ? 'bg-success-bg text-success' : 'bg-warning-bg text-warning'
              }`}
            >
              {isEquirectangular
                ? `True 2:1 360° (${dims.w}×${dims.h})`
                : `${dims.w}×${dims.h} · Wide photo (horizon wrap)`}
            </span>
          )}
        </div>
        <input
          className={inputClass}
          placeholder="/images/panoramas/taj-mahal-pano-360.jpg or https://..."
          value={draft.desktopImageUrl}
          onChange={(e) => {
            setDims(null);
            onUpdate({ desktopImageUrl: e.target.value });
          }}
        />
        <input
          type="file"
          accept="image/*"
          disabled={uploadingKey !== null}
          onChange={(e) => void handleFile(e.target.files?.[0], 'desktopImageUrl')}
          className="mt-2 block w-full text-xs"
        />
        {draft.desktopImageUrl && (
          <img
            src={draft.desktopImageUrl}
            alt={draft.altText}
            onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            onError={() => setDims(null)}
            className="mt-2 h-36 w-full rounded-lg object-cover"
          />
        )}
        <p className="mt-2 truncate text-[11px] text-text-muted">
          {uploadingKey === `${draft.id}:desktopImageUrl` ? 'Uploading to Cloudflare R2…' : draft.desktopImageUrl || 'Choose a preset, paste a path/URL, or upload'}
        </p>
      </div>

      <div className="rounded-lg border border-border p-3">
        <label className="text-xs font-semibold text-text-secondary">
          Mobile panorama (optional URL or upload)
          <input
            className={inputClass}
            placeholder="/images/panoramas/... or leave blank for desktop"
            value={draft.mobileImageUrl ?? ''}
            onChange={(e) => onUpdate({ mobileImageUrl: e.target.value || undefined })}
          />
          <input
            type="file"
            accept="image/*"
            disabled={uploadingKey !== null}
            onChange={(e) => void handleFile(e.target.files?.[0], 'mobileImageUrl')}
            className="mt-2 block w-full text-xs"
          />
        </label>
        <p className="mt-2 truncate text-[11px] text-text-muted">
          {uploadingKey === `${draft.id}:mobileImageUrl` ? 'Uploading…' : draft.mobileImageUrl || 'Uses desktop panorama'}
        </p>
      </div>
    </>
  );
}
