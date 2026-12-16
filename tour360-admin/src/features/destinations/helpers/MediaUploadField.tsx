'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import type { MediaRow } from '../destinations.model';

interface MediaUploadFieldProps {
  assets?: MediaRow[];
  files: File[];
  onFilesChange: (files: File[]) => void;
  uploading: boolean;
}

export function MediaUploadField({
  assets = [],
  files,
  onFilesChange,
  uploading,
}: MediaUploadFieldProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-elevated/30 p-4">
      <div>
        <p className="text-xs font-bold text-text-primary">Photos and 360° video</p>
        <p className="mt-1 text-[11px] text-text-muted">
          Upload images or MP4 files directly to the configured Cloudflare R2 bucket.
        </p>
      </div>

      {assets.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {assets.map((asset) =>
            asset.assetType.startsWith('video') ? (
              <div key={asset.id} className="flex aspect-video items-center justify-center rounded-lg bg-slate-900 text-white">
                <AppIcon name="video360" size={18} />
              </div>
            ) : (
              <img key={asset.id} src={asset.cdnUrl} alt="Saved destination media" className="aspect-video w-full rounded-lg border border-border object-cover" />
            ),
          )}
        </div>
      )}

      <label className="block cursor-pointer rounded-lg border border-dashed border-primary/40 bg-surface px-4 py-4 text-center text-xs font-semibold text-primary hover:bg-primary/5">
        <AppIcon name="upload" size={16} className="mx-auto mb-1" />
        Choose media files
        <input
          type="file"
          accept="image/*,video/mp4"
          multiple
          disabled={uploading}
          className="sr-only"
          onChange={(event) => onFilesChange([...files, ...Array.from(event.target.files ?? [])])}
        />
      </label>

      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((file, index) => (
            <div key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 text-[11px] text-text-secondary">
              <span className="truncate">
                {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={() => onFilesChange(files.filter((_, fileIndex) => fileIndex !== index))}
                className="text-danger"
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {uploading && <p className="text-[11px] font-semibold text-primary">Uploading to R2…</p>}
    </div>
  );
}
