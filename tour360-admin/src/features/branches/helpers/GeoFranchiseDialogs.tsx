'use client';

import React, { useMemo } from 'react';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import type { BranchRow, FranchiseFormState, GeoFormState, GeoNode } from '../branches.model';

export function GeoCreateDialog({
  open, form, geoNodes, isPending, onClose, onChange, onSubmit,
}: {
  open: boolean;
  form: GeoFormState;
  geoNodes: GeoNode[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: GeoFormState) => void;
  onSubmit: () => void;
}) {
  const fields = useMemo<DynamicFieldConfig<GeoFormState>[]>(() => {
    const parentType = form.geoType === 'state' ? 'country' : 'state';
    return [
      {
        key: 'geoType',
        label: 'Level',
        type: 'select',
        options: [
          { value: 'country', label: 'Country' },
          { value: 'state', label: 'State / Province' },
          { value: 'city', label: 'City' },
        ],
      },
      {
        key: 'geoParentId',
        label: `Parent ${form.geoType === 'state' ? 'Country' : 'State'}`,
        type: 'select',
        placeholder: 'Select Parent...',
        hidden: (f) => f.geoType === 'country',
        options: geoNodes.filter((n) => n.nodeType === parentType).map((p) => ({ value: p.id, label: p.name })),
      },
      { key: 'geoName', label: 'Node Name', type: 'text', placeholder: 'e.g. Rajasthan or Jaipur' },
      { key: 'geoIso', label: 'ISO Code', type: 'text', className: 'font-mono', hidden: (f) => f.geoType !== 'country' },
      { key: 'geoTz', label: 'Timezone', type: 'text', className: 'font-mono' },
    ];
  }, [geoNodes, form.geoType]);

  const handleChange = (next: GeoFormState) => {
    onChange(next.geoType !== form.geoType ? { ...next, geoParentId: '' } : next);
  };

  return (
    <DynamicFormDialog
      open={open}
      onClose={onClose}
      title="Add Geography Hierarchy Node"
      size="sm"
      columns={1}
      form={form}
      fields={fields}
      submitLabel="Create Node"
      isPending={isPending}
      submitDisabled={!form.geoName.trim() || (form.geoType !== 'country' && !form.geoParentId)}
      onChange={handleChange}
      onSubmit={onSubmit}
    />
  );
}

export function FranchiseCreateDialog({
  open, form, branches, isPending, onClose, onChange, onSubmit,
}: {
  open: boolean;
  form: FranchiseFormState;
  branches: BranchRow[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: FranchiseFormState) => void;
  onSubmit: () => void;
}) {
  const fields = useMemo<DynamicFieldConfig<FranchiseFormState>[]>(() => [
    {
      key: 'branchId',
      label: 'Franchise Branch',
      type: 'select',
      colSpan: 2,
      placeholder: 'Select Franchise Unit...',
      options: branches.filter((b) => b.ownershipType === 'franchise').map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })),
    },
    { key: 'legalEntityName', label: 'Legal Entity Name', type: 'text', colSpan: 2, placeholder: 'Kyoto Cultural Tours K.K.' },
    { key: 'platformShareBps', label: 'Platform Share (BPS)', type: 'number', min: 0 },
    { key: 'franchiseFeeMinor', label: 'Onboarding Fee (Minor)', type: 'number', min: 0 },
  ], [branches]);

  return (
    <DynamicFormDialog
      open={open}
      onClose={onClose}
      title="Create Franchise Commercial Agreement"
      size="md"
      form={form}
      fields={fields}
      submitLabel="Save Agreement"
      isPending={isPending}
      submitDisabled={!form.branchId || !form.legalEntityName.trim()}
      onChange={onChange}
      onSubmit={onSubmit}
    />
  );
}
