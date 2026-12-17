'use client';

import React, { useMemo } from 'react';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import type {
  AdminProductRow,
  AllocateStockForm,
  CreateProductForm,
  MarketplaceBranchOption,
  MarketplaceDestinationOption,
} from '../marketplace.model';

export function CreateProductDialog({
  open, form, destinations, isPending, onClose, onChange, onSubmit,
}: {
  open: boolean;
  form: CreateProductForm;
  destinations: MarketplaceDestinationOption[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: CreateProductForm) => void;
  onSubmit: () => void;
}) {
  const fields = useMemo<DynamicFieldConfig<CreateProductForm>[]>(() => [
    {
      key: 'destinationId',
      label: 'Linked Destination',
      type: 'select',
      colSpan: 2,
      options: destinations.map((d) => ({ value: d.id, label: d.name })),
    },
    { key: 'title', label: 'Product Title', type: 'text', colSpan: 2 },
    { key: 'description', label: 'Description', type: 'textarea', rows: 2, colSpan: 2 },
    {
      key: 'category',
      label: 'Category',
      type: 'select',
      options: [
        { value: 'handicraft', label: 'Handicraft' },
        { value: 'vr_gear', label: 'VR Headset Gear' },
        { value: 'souvenir', label: 'Souvenir' },
      ],
    },
    { key: 'basePriceMinor', label: 'Price (Minor)', type: 'number', min: 0 },
    {
      key: 'baseCurrency',
      label: 'Currency',
      type: 'select',
      options: [
        { value: 'USD', label: 'USD' },
        { value: 'INR', label: 'INR' },
        { value: 'EUR', label: 'EUR' },
      ],
    },
    { key: 'weightGrams', label: 'Weight (g)', type: 'number', min: 1 },
  ], [destinations]);

  const effectiveForm = useMemo(
    () => ({ ...form, destinationId: form.destinationId || destinations[0]?.id || '' }),
    [form, destinations],
  );

  return (
    <DynamicFormDialog
      open={open}
      onClose={onClose}
      title="Publish Central Product SKU"
      size="md"
      form={effectiveForm}
      fields={fields}
      submitLabel="Publish SKU"
      pendingLabel="Publishing..."
      isPending={isPending}
      submitDisabled={!form.title.trim() || destinations.length === 0}
      onChange={onChange}
      onSubmit={onSubmit}
    />
  );
}

export function AllocateStockDialog({
  open, form, branches, products, isPending, onClose, onChange, onSubmit,
}: {
  open: boolean;
  form: AllocateStockForm;
  branches: MarketplaceBranchOption[];
  products: AdminProductRow[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: AllocateStockForm) => void;
  onSubmit: () => void;
}) {
  const fields = useMemo<DynamicFieldConfig<AllocateStockForm>[]>(() => [
    {
      key: 'branchId',
      label: 'Target Branch',
      type: 'select',
      colSpan: 2,
      options: branches.map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })),
    },
    {
      key: 'productId',
      label: 'Product SKU',
      type: 'select',
      colSpan: 2,
      options: products.map((p) => ({ value: p.id, label: `${p.sku} · ${p.title}` })),
    },
    { key: 'variantId', label: 'Variant Key', type: 'text', className: 'font-mono' },
    { key: 'allocatedQty', label: 'Quantity', type: 'number', min: 1 },
  ], [branches, products]);

  const effectiveForm = useMemo(
    () => ({
      ...form,
      branchId: form.branchId || branches[0]?.id || '',
      productId: form.productId || products[0]?.id || '',
    }),
    [form, branches, products],
  );

  return (
    <DynamicFormDialog
      open={open}
      onClose={onClose}
      title="Allocate Product Stock to Branch"
      size="sm"
      form={effectiveForm}
      fields={fields}
      submitLabel="Allocate Units"
      isPending={isPending}
      submitDisabled={branches.length === 0 || products.length === 0 || !Number.isFinite(form.allocatedQty) || form.allocatedQty < 1}
      onChange={onChange}
      onSubmit={onSubmit}
    />
  );
}
