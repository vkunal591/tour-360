'use client';

import React, { useState } from 'react';
import { ResponsiveDialog } from './ResponsiveDialog';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (note?: string) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'primary' | 'danger' | 'warning';
  isPending?: boolean;
  requireNote?: boolean;
  noteLabel?: string;
  notePlaceholder?: string;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'primary',
  isPending = false,
  requireNote = false,
  noteLabel = 'Reason / Notes',
  notePlaceholder = 'Enter details...',
}: ConfirmDialogProps) {
  const [note, setNote] = useState('');

  const handleClose = () => {
    setNote('');
    onClose();
  };

  const confirmStyle =
    variant === 'danger'
      ? 'bg-danger text-white hover:opacity-90'
      : variant === 'warning'
        ? 'bg-warning text-white hover:opacity-90'
        : 'bg-primary text-primary-foreground hover:bg-primary-hover';

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || (requireNote && !note.trim())}
            onClick={() => {
              onConfirm(note.trim() || undefined);
              setNote('');
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${confirmStyle}`}
          >
            {isPending ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-text-secondary">{description}</p>
        {requireNote && (
          <div>
            <label className="block text-xs font-semibold text-text-secondary">{noteLabel}</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={notePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            />
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
