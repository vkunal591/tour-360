'use client';

import React, { useMemo } from 'react';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import type { AdminGuideOnboardForm, GuideBranchOption } from '../guides.model';

interface AdminGuideOnboardDialogProps {
  open: boolean;
  form: AdminGuideOnboardForm;
  branches: GuideBranchOption[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: AdminGuideOnboardForm) => void;
  onSubmit: () => void;
}

export function AdminGuideOnboardDialog({
  open, form, branches, isPending, onClose, onChange, onSubmit,
}: AdminGuideOnboardDialogProps) {
  const fields = useMemo<DynamicFieldConfig<AdminGuideOnboardForm>[]>(() => [
    {
      section: 'Assignment & Verification',
      key: 'targetBranchId',
      label: 'Branch Assignment',
      type: 'select',
      placeholder: 'Select branch...',
      options: branches.map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })),
    },
    {
      key: 'verificationStatus',
      label: 'Verification Status',
      type: 'segmented',
      options: [
        { value: 'verified', label: 'Verified' },
        { value: 'pending', label: 'Pending' },
      ],
    },
    { section: 'Guide Identity', key: 'fullName', label: 'Full Name', type: 'text', icon: 'users', placeholder: 'e.g. Kabir Sharma' },
    { key: 'email', label: 'Email', type: 'email', placeholder: 'guide@tour360.com' },
    { key: 'phone', label: 'Phone (optional)', type: 'text', placeholder: '+91 98...' },
    { key: 'password', label: 'Initial Password (optional)', type: 'password', placeholder: 'Default temporary password' },
    { section: 'Expertise & Languages', key: 'category', label: 'Category', type: 'text' },
    { key: 'yearsExp', label: 'Years Experience', type: 'number', min: 0, max: 60 },
    { key: 'languages', label: 'Languages', type: 'tags', placeholder: 'en, hi' },
    { key: 'specs', label: 'Specialisations', type: 'tags', placeholder: 'Add specialisation...' },
  ], [branches]);

  return (
    <DynamicFormDialog
      open={open} onClose={onClose} title="Onboard Live Guide"
      subtitle="Provision a verified guide directly into an operating branch." size="md"
      form={form} fields={fields} submitLabel="Onboard Guide" pendingLabel="Onboarding..."
      isPending={isPending} submitDisabled={!form.targetBranchId || !form.fullName.trim() || !form.email.trim()}
      onChange={onChange} onSubmit={onSubmit}
    />
  );
}
