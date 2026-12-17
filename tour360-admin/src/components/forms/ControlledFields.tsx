'use client';

import React, { useState } from 'react';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';

const CONTROL_BASE =
  'w-full rounded-xl border border-border bg-subtle px-3.5 py-2.5 text-[13px] text-text-primary outline-none transition placeholder:text-text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10';

interface BaseControlledProps {
  label: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  className?: string;
}

function ControlledFieldGroup({
  label, helperText, error, required, children,
}: BaseControlledProps & { children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-xs">
      <span className="block text-[11px] font-bold uppercase tracking-[0.05em] text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </span>
      {children}
      {error ? (
        <span className="block rounded-lg bg-danger-bg px-2.5 py-1 text-[11px] font-medium text-danger">{error}</span>
      ) : helperText ? (
        <span className="block text-[11px] leading-relaxed text-text-muted">{helperText}</span>
      ) : null}
    </label>
  );
}

interface ControlledInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>,
    BaseControlledProps {
  icon?: AdminIconName;
  onValueChange: (value: string) => void;
}

export function ControlledInput({
  label, helperText, error, required, icon, type = 'text', className = '', onValueChange, ...props
}: ControlledInputProps) {
  const [revealPassword, setRevealPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword && revealPassword ? 'text' : type;

  return (
    <ControlledFieldGroup label={label} helperText={helperText} error={error} required={required}>
      <div className="relative">
        {icon && (
          <AppIcon name={icon} size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
        )}
        <input
          type={effectiveType}
          aria-invalid={Boolean(error)}
          {...props}
          onChange={(e) => onValueChange(e.target.value)}
          className={`${CONTROL_BASE} ${error ? 'border-danger focus:border-danger focus:ring-danger/10' : ''} ${icon ? 'pl-9' : ''} ${isPassword ? 'pr-10' : ''} ${className}`}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setRevealPassword((v) => !v)}
            aria-label={revealPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
          >
            <AppIcon name="eye" size={14} />
          </button>
        )}
      </div>
    </ControlledFieldGroup>
  );
}

export interface ControlledSelectOption {
  value: string;
  label: string;
}

interface ControlledSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'>,
    BaseControlledProps {
  options: ControlledSelectOption[];
  placeholder?: string;
  onValueChange: (value: string) => void;
}

export function ControlledSelect({
  label, helperText, error, required, options, placeholder, className = '', onValueChange, ...props
}: ControlledSelectProps) {
  return (
    <ControlledFieldGroup label={label} helperText={helperText} error={error} required={required}>
      <select
        aria-invalid={Boolean(error)}
        {...props}
        onChange={(e) => onValueChange(e.target.value)}
        className={`${CONTROL_BASE} cursor-pointer bg-surface ${error ? 'border-danger focus:border-danger focus:ring-danger/10' : ''} ${className}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </ControlledFieldGroup>
  );
}

interface ControlledTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'>,
    BaseControlledProps {
  onValueChange: (value: string) => void;
}

export function ControlledTextarea({
  label, helperText, error, required, rows = 3, className = '', onValueChange, ...props
}: ControlledTextareaProps) {
  return (
    <ControlledFieldGroup label={label} helperText={helperText} error={error} required={required}>
      <textarea
        rows={rows}
        aria-invalid={Boolean(error)}
        {...props}
        onChange={(e) => onValueChange(e.target.value)}
        className={`${CONTROL_BASE} ${error ? 'border-danger focus:border-danger focus:ring-danger/10' : ''} ${className}`}
      />
    </ControlledFieldGroup>
  );
}
