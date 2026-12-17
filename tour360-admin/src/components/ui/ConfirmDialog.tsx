'use client';

import React, { useEffect, useState } from 'react';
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
  notePlaceholder = 'Enter reason...',
}: ConfirmDialogProps) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) setNote('');
  }, [open]);

  const handleClose = () => {
    if (!isPending) onClose();
  };

  const haloClasses =
    variant === 'danger'
      ? 'bg-danger-bg text-danger ring-danger/20'
      : variant === 'warning'
        ? 'bg-warning-bg text-warning ring-warning/20'
        : 'bg-primary/10 text-primary ring-primary/20';

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      title={title}
      size="sm"
      closeDisabled={isPending}
      footer={
        <>
          <AppButton variant="secondary" disabled={isPending} onClick={handleClose}>
            Cancel
          </AppButton>
          <AppButton
            variant={variant}
            loading={isPending}
            loadingLabel="Processing..."
            disabled={requireNote && note.trim().length < 3}
            onClick={() => {
              const trimmed = note.trim();
              onConfirm(trimmed || undefined);
            }}
          >
            {confirmLabel}
          </AppButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-subtle/60 p-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${haloClasses}`}>
            <AppIcon name={variant === 'primary' ? 'check' : 'shieldAlert'} size={18} />
          </div>
          <p className="text-[13px] leading-relaxed text-text-secondary">{description}</p>
        </div>

        {requireNote && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-text-secondary">{noteLabel}</label>
              <span className="text-[11px] text-text-muted">{note.trim().length}/3 min chars</span>
            </div>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={notePlaceholder}
              className="w-full rounded-xl border border-border bg-subtle px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10"
            />
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
