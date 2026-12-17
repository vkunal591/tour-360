'use client';

import React, { useEffect, useState } from 'react';
import {
  Control,
  Controller,
  FieldError,
  FieldValues,
  Path,
  UseFormRegisterReturn,
} from 'react-hook-form';
import {
  CurrencyCode,
  toMajorUnitsString,
  toMinorUnits,
} from '@tour360/shared-contracts';
import { useAppTranslation } from '@/lib/i18n';

interface WrapperProps {
  label: string;
  error?: FieldError;
  helperText?: string;
  required?: boolean;
  children: React.ReactNode;
}

function FormFieldWrapper({
  label,
  error,
  helperText,
  required,
  children,
}: WrapperProps) {
  const { t } = useAppTranslation();
  const errorMessage = error?.message ? t(error.message) : undefined;

  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-bold uppercase tracking-[0.04em] text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {errorMessage ? (
        <p className="rounded-lg bg-danger-bg px-2.5 py-1.5 text-xs font-medium text-danger">{errorMessage}</p>
      ) : helperText ? (
        <p className="text-[11px] leading-relaxed text-text-muted">{helperText}</p>
      ) : null}
    </div>
  );
}

interface TextInputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  registration: UseFormRegisterReturn;
  error?: FieldError;
  helperText?: string;
}

export function TextInputField({
  label,
  registration,
  error,
  helperText,
  required,
  className = '',
  ...props
}: TextInputFieldProps) {
  return (
    <FormFieldWrapper label={label} error={error} helperText={helperText} required={required}>
      <input
        {...registration}
        {...props}
        className={`w-full rounded-xl border bg-subtle px-3.5 py-2.5 text-[13px] text-text-primary outline-none transition placeholder:text-text-muted focus:bg-surface focus:ring-4 focus:ring-primary/10 ${
          error ? 'border-danger' : 'border-border focus:border-primary'
        } ${className}`}
      />
    </FormFieldWrapper>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  registration: UseFormRegisterReturn;
  options: SelectOption[];
  error?: FieldError;
  helperText?: string;
}

export function SelectField({
  label,
  registration,
  options,
  error,
  helperText,
  required,
  ...props
}: SelectFieldProps) {
  return (
    <FormFieldWrapper label={label} error={error} helperText={helperText} required={required}>
      <select
        {...registration}
        {...props}
        className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-[13px] text-text-primary outline-none transition focus:ring-4 focus:ring-primary/10 ${
          error ? 'border-danger' : 'border-border focus:border-primary'
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FormFieldWrapper>
  );
}

interface MoneyInputFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  currency: CurrencyCode;
  error?: FieldError;
  required?: boolean;
}

function MoneyControlledInput({
  value, currency, error, onChange, onBlur,
}: {
  value: unknown;
  currency: CurrencyCode;
  error?: FieldError;
  onChange: (minor: number) => void;
  onBlur: () => void;
}) {
  const formatted = typeof value === 'number' ? toMajorUnitsString(value, currency) : '';
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(formatted);

  useEffect(() => {
    if (!focused) setDraft(formatted);
  }, [formatted, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => { setDraft(e.target.value); onChange(toMinorUnits(e.target.value, currency)); }}
      onBlur={() => {
        setFocused(false);
        const minor = toMinorUnits(draft, currency);
        onChange(minor);
        setDraft(toMajorUnitsString(minor, currency));
        onBlur();
      }}
      placeholder="0.00"
      aria-invalid={Boolean(error)}
      className={`w-full rounded-xl border bg-subtle px-3.5 py-2.5 font-mono text-[13px] text-text-primary outline-none transition focus:bg-surface focus:ring-4 focus:ring-primary/10 ${error ? 'border-danger' : 'border-border focus:border-primary'}`}
    />
  );
}

export function MoneyInputField<T extends FieldValues>({
  control, name, label, currency, error, required,
}: MoneyInputFieldProps<T>) {
  return (
    <FormFieldWrapper label={`${label} (${currency})`} error={error} required={required} helperText="Stored safely as integer minor units">
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <MoneyControlledInput value={field.value} currency={currency} error={error} onChange={(minor) => field.onChange(minor)} onBlur={field.onBlur} />
        )}
      />
    </FormFieldWrapper>
  );
}
