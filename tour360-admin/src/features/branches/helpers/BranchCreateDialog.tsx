'use client';

import React, { useMemo } from 'react';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import type { BranchFormState, GeoNode } from '../branches.model';

interface BranchCreateDialogProps {
  open: boolean;
  form: BranchFormState;
  geoNodes: GeoNode[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: BranchFormState) => void;
  onSubmit: () => void;
}

export function BranchCreateDialog({
  open, form, geoNodes, isPending, onClose, onChange, onSubmit,
}: BranchCreateDialogProps) {
  const fields = useMemo<DynamicFieldConfig<BranchFormState>[]>(() => {
    const countries = geoNodes.filter((n) => n.nodeType === 'country');
    const states = geoNodes.filter((n) => n.nodeType === 'state' && (!form.countryId || n.parentId === form.countryId));
    const cities = geoNodes.filter((n) => n.nodeType === 'city' && (!form.stateId || n.parentId === form.stateId));

    return [
      { key: 'branchCode', label: 'Branch Code', type: 'text', placeholder: 'e.g. IN-DEL-01', className: 'font-mono' },
      {
        key: 'ownershipType',
        label: 'Ownership Type',
        type: 'select',
        options: [
          { value: 'company_owned', label: 'Company-Owned Branch' },
          { value: 'franchise', label: 'Franchise Partner' },
        ],
      },
      { key: 'countryId', label: 'Country', type: 'select', placeholder: 'Select Country...', options: countries.map((c) => ({ value: c.id, label: `${c.name} (${c.isoCode})` })) },
      { key: 'stateId', label: 'State / Region', type: 'select', placeholder: 'Select State...', options: states.map((s) => ({ value: s.id, label: s.name })) },
      { key: 'cityId', label: 'City', type: 'select', placeholder: 'Select City...', options: cities.map((c) => ({ value: c.id, label: c.name })) },
      { key: 'timezone', label: 'IANA Timezone', type: 'text', className: 'font-mono' },
      { key: 'branchName', label: 'Unit Name', type: 'text', placeholder: 'Delhi Heritage Branch', colSpan: 2 },
      { key: 'address', label: 'Street Address', type: 'text', placeholder: 'Full local office address...', colSpan: 2 },
    ];
  }, [geoNodes, form.countryId, form.stateId]);

  const handleChange = (next: BranchFormState) => {
    if (next.countryId !== form.countryId) {
      onChange({ ...next, stateId: '', cityId: '' });
    } else if (next.stateId !== form.stateId) {
      onChange({ ...next, cityId: '' });
    } else {
      onChange(next);
    }
  };

  return (
    <DynamicFormDialog
      open={open}
      onClose={onClose}
      title="Register Operating Branch or Franchise"
      size="lg"
      form={form}
      fields={fields}
      submitLabel="Create Unit"
      pendingLabel="Creating..."
      isPending={isPending}
      submitDisabled={!form.branchCode.trim() || !form.branchName.trim() || !form.countryId || !form.stateId || !form.cityId || !form.address.trim()}
      onChange={handleChange}
      onSubmit={onSubmit}
    />
  );
}
