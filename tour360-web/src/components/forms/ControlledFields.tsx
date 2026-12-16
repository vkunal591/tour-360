'use client';

import React from 'react';

const CONTROL_BASE =
  'w-full rounded-xl border border-border bg-canvas/70 px-3.5 py-2.5 text-[13px] text-text-primary outline-none transition placeholder:text-text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10';

interface BaseControlledProps {
  label: string;
  helperText?: string;
  required?: boolean;
  className?: string;
}

function ControlledFieldGroup({
  label, helperText, required, children,
}: BaseControlledProps & { children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-xs">
      <span className="block text-[11px] font-bold uppercase tracking-[0.05em] text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </span>
      {children}
      {helperText && <span className="block text-[11px] text-text-muted">{helperText}</span>}
    </label>
  );
}

interface ControlledInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>,
    BaseControlledProps {
  onValueChange: (value: string) => void;
}

export function ControlledInput({
  label, helperText, required, className = '', onValueChange, ...props
}: ControlledInputProps) {
  return (
    <ControlledFieldGroup label={label} helperText={helperText} required={required}>
      <input {...props} onChange={(e) => onValueChange(e.target.value)} className={`${CONTROL_BASE} ${className}`} />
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
  label, helperText, required, options, placeholder, className = '', onValueChange, ...props
}: ControlledSelectProps) {
  return (
    <ControlledFieldGroup label={label} helperText={helperText} required={required}>
      <select {...props} onChange={(e) => onValueChange(e.target.value)} className={`${CONTROL_BASE} cursor-pointer bg-surface ${className}`}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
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
  label, helperText, required, rows = 3, className = '', onValueChange, ...props
}: ControlledTextareaProps) {
  return (
    <ControlledFieldGroup label={label} helperText={helperText} required={required}>
      <textarea rows={rows} {...props} onChange={(e) => onValueChange(e.target.value)} className={`${CONTROL_BASE} ${className}`} />
    </ControlledFieldGroup>
  );
}
