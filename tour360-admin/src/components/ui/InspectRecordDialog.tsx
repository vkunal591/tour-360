'use client';

import React from 'react';
import { AdminIconName } from './AppIcon';
import { DetailField, DetailGrid } from './DetailGrid';
import { DialogSize, DialogVariant, ResponsiveDialog } from './ResponsiveDialog';

interface InspectRecordDialogProps<T> {
  item: T | null;
  onClose: () => void;
  title: (item: T) => string;
  fields: (item: T) => DetailField[];
  subtitle?: (item: T) => string | undefined;
  icon?: AdminIconName;
  badge?: (item: T) => React.ReactNode;
  size?: DialogSize;
  variant?: DialogVariant;
  showRawData?: boolean;
  extraContent?: (item: T) => React.ReactNode;
  footer?: (item: T) => React.ReactNode;
}

export function InspectRecordDialog<T>({
  item,
  onClose,
  title,
  fields,
  subtitle,
  icon = 'eye',
  badge,
  size = 'md',
  variant = 'drawer',
  showRawData = true,
  extraContent,
  footer,
}: InspectRecordDialogProps<T>) {
  return (
    <ResponsiveDialog
      open={Boolean(item)}
      onClose={onClose}
      title={item ? title(item) : ''}
      subtitle={item && subtitle ? subtitle(item) : undefined}
      badge={item && badge ? badge(item) : undefined}
      icon={icon}
      size={size}
      variant={variant}
      footer={item && footer ? footer(item) : undefined}
    >
      {item && (
        <div className="space-y-5">
          <DetailGrid fields={fields(item)} rawData={showRawData ? item : undefined} />
          {extraContent?.(item)}
        </div>
      )}
    </ResponsiveDialog>
  );
}
