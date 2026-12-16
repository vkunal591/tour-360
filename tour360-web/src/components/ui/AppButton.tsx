'use client';

import React from 'react';
import { AppIcon, WebIconName } from './AppIcon';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'warning' | 'ghost' | 'outline-success';
type ButtonSize = 'sm' | 'md';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary shadow-sm hover:bg-primary-hover',
  secondary: 'border border-border bg-surface text-text-secondary shadow-sm hover:border-primary/40 hover:bg-elevated hover:text-text-primary',
  danger: 'bg-danger text-white shadow-sm hover:opacity-90',
  warning: 'bg-warning text-white shadow-sm hover:opacity-90',
  ghost: 'text-text-secondary hover:bg-elevated hover:text-text-primary',
  'outline-success': 'border border-success/40 bg-success-bg text-success hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
};

interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: WebIconName;
  iconSize?: number;
  loading?: boolean;
  loadingLabel?: string;
}

export function AppButton({
  variant = 'primary',
  size = 'md',
  icon,
  iconSize = 14,
  loading = false,
  loadingLabel,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: AppButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {icon && <AppIcon name={icon} size={iconSize} />}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}
