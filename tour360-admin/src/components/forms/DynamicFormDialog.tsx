'use client';

import React, { useEffect, useState } from 'react';
import { AdminIconName } from '../ui/AppIcon';
import { FormDialog } from '../ui/FormDialog';
import type { DialogSize } from '../ui/ResponsiveDialog';
import {
  ControlledInput,
  ControlledSelect,
  ControlledSelectOption,
  ControlledTextarea,
} from './ControlledFields';
import { ControlledSegmentedControl, ControlledSwitch, ControlledTagChips } from './ControlledRichFields';

export interface DynamicFieldConfig<TForm> {
  key: keyof TForm & string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' | 'segmented' | 'switch' | 'tags';
  section?: string;
  icon?: AdminIconName;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  colSpan?: 1 | 2;
  min?: number;
  max?: number;
  rows?: number;
  className?: string;
  options?: ControlledSelectOption[];
  hidden?: (form: TForm) => boolean;
}

interface DynamicFormDialogProps<TForm> {
  open: boolean;
  title: string;
  subtitle?: string;
  size?: DialogSize;
  form: TForm;
  fields: DynamicFieldConfig<TForm>[];
  columns?: 1 | 2;
  submitLabel?: string;
  pendingLabel?: string;
  isPending?: boolean;
  submitDisabled?: boolean;
  errors?: Partial<Record<keyof TForm & string, string>>;
  onClose: () => void;
  onChange: (next: TForm) => void;
  onSubmit: () => void;
  children?: React.ReactNode;
}

export function DynamicFormDialog<TForm>({
  open, title, subtitle, size = 'md', form, fields, columns = 2,
  submitLabel, pendingLabel, isPending, submitDisabled, errors,
  onClose, onChange, onSubmit, children,
}: DynamicFormDialogProps<TForm>) {
  const [numericDrafts, setNumericDrafts] = useState<Record<string, string>>({});
  const visibleFields = fields.filter((f) => !f.hidden?.(form));

  useEffect(() => {
    if (!open) setNumericDrafts({});
  }, [open]);

  const setField = (field: DynamicFieldConfig<TForm>, raw: string | boolean) => {
    if (field.type === 'number') {
      const str = String(raw);
      setNumericDrafts((prev) => ({ ...prev, [field.key]: str }));
      if (str.trim() === '' || str === '-' || str.endsWith('.')) return;
      const parsed = Number(str);
      if (!Number.isNaN(parsed)) onChange({ ...form, [field.key]: parsed });
      return;
    }
    onChange({ ...form, [field.key]: raw });
  };

  return (
    <FormDialog
      open={open} onClose={onClose} title={title} subtitle={subtitle} size={size}
      submitLabel={submitLabel} pendingLabel={pendingLabel}
      isPending={isPending} submitDisabled={submitDisabled} onSubmit={onSubmit}
    >
      <div className={columns === 2 ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : 'space-y-4'}>
        {visibleFields.map((f) => {
          const rawVal = (form as Record<string, unknown>)[f.key];
          const val = f.type === 'number' && f.key in numericDrafts ? numericDrafts[f.key] : String(rawVal ?? '');
          const fieldError = errors?.[f.key];
          const spanClass = columns === 2 && f.colSpan === 2 ? 'sm:col-span-2' : '';

          return (
            <React.Fragment key={f.key}>
              {f.section && (
                <div className={columns === 2 ? 'border-b border-border pb-1 pt-1 sm:col-span-2' : 'border-b border-border pb-1 pt-1'}>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">{f.section}</p>
                </div>
              )}
              <div className={spanClass}>
                {f.type === 'select' ? (
                  <ControlledSelect label={f.label} value={val} error={fieldError} options={f.options ?? []} placeholder={f.placeholder} helperText={f.helperText} required={f.required} className={f.className} onValueChange={(n) => setField(f, n)} />
                ) : f.type === 'segmented' ? (
                  <ControlledSegmentedControl label={f.label} value={val} options={f.options ?? []} helperText={f.helperText} onValueChange={(n) => setField(f, n)} />
                ) : f.type === 'switch' ? (
                  <ControlledSwitch label={f.label} description={f.helperText} checked={Boolean(rawVal)} onChange={(n) => setField(f, n)} />
                ) : f.type === 'tags' ? (
                  <ControlledTagChips label={f.label} value={val} placeholder={f.placeholder} helperText={f.helperText} onValueChange={(n) => setField(f, n)} />
                ) : f.type === 'textarea' ? (
                  <ControlledTextarea label={f.label} value={val} error={fieldError} rows={f.rows} placeholder={f.placeholder} helperText={f.helperText} required={f.required} className={f.className} onValueChange={(n) => setField(f, n)} />
                ) : (
                  <ControlledInput type={f.type} icon={f.icon} label={f.label} value={val} error={fieldError} min={f.min} max={f.max} placeholder={f.placeholder} helperText={f.helperText} required={f.required} className={f.className} onValueChange={(n) => setField(f, n)} />
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {children}
    </FormDialog>
  );
}
