'use client';

import React, { useState } from 'react';
import { AppButton } from './AppButton';
import { AppIcon } from './AppIcon';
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
  open, onClose, onConfirm, title, description,
  confirmLabel = 'Confirm', variant = 'primary', isPending = false,
  requireNote = false, noteLabel = 'Reason / Notes', notePlaceholder = 'Enter details...',
}: ConfirmDialogProps) {
  const [note, setNote] = useState('');

  const handleClose = () => { setNote(''); onClose(); };
  const haloClasses =
    variant === 'danger' ? 'bg-danger-bg text-danger ring-danger/20'
      : variant === 'warning' ? 'bg-warning-bg text-warning ring-warning/20'
      : 'bg-primary-soft text-primary ring-primary/20';

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      title={title}
      size="sm"
      footer={
        <>
          <AppButton variant="secondary" disabled={isPending} onClick={handleClose}>Cancel</AppButton>
          <AppButton
            variant={variant}
            loading={isPending}
            loadingLabel="Processing..."
            disabled={requireNote && !note.trim()}
            onClick={() => { onConfirm(note.trim() || undefined); setNote(''); }}
          >
            {confirmLabel}
          </AppButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-elevated/45 p-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${haloClasses}`}>
            <AppIcon name={variant === 'primary' ? 'checkCircle' : 'alertTriangle'} size={18} />
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">{description}</p>
        </div>
        {requireNote && (
          <div>
            <label className="block text-xs font-semibold text-text-secondary">{noteLabel}</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={notePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
