'use client';

import React, { useId } from 'react';
import { AdminIconName } from './AppIcon';
import { AppButton } from './AppButton';
import { DialogSize, DialogVariant, ResponsiveDialog } from './ResponsiveDialog';

interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: AdminIconName;
  size?: DialogSize;
  variant?: DialogVariant;
  submitLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  submitVariant?: 'primary' | 'danger' | 'warning';
  isPending?: boolean;
  submitDisabled?: boolean;
  onSubmit: () => void;
  children: React.ReactNode;
}

export function FormDialog({
  open,
  onClose,
  title,
  subtitle,
  icon = 'sliders',
  size = 'md',
  variant = 'modal',
  submitLabel = 'Save',
  pendingLabel = 'Saving...',
  cancelLabel = 'Cancel',
  submitVariant = 'primary',
  isPending = false,
  submitDisabled = false,
  onSubmit,
  children,
}: FormDialogProps) {
  const formId = useId();

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      variant={variant}
      closeDisabled={isPending}
      footer={
        <>
          <AppButton variant="secondary" disabled={isPending} onClick={onClose}>
            {cancelLabel}
          </AppButton>
          <AppButton
            type="submit"
            form={formId}
            variant={submitVariant}
            loading={isPending}
            loadingLabel={pendingLabel}
            disabled={submitDisabled}
          >
            {submitLabel}
          </AppButton>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (!isPending && !submitDisabled) onSubmit();
        }}
        className="space-y-4 text-[13px]"
      >
        {children}
      </form>
    </ResponsiveDialog>
  );
}
