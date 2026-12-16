'use client';

import React, { useMemo } from 'react';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { ControlledInput, ControlledSelect } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import {
  WEEKDAY_NAMES,
  type BranchGuideCandidateForm,
  type GuideAvailabilityForm,
  type GuideDestinationOption,
  type GuideRecord,
} from '../guides.model';

const CANDIDATE_FIELDS: DynamicFieldConfig<BranchGuideCandidateForm>[] = [
  { section: 'Candidate Contact', key: 'fullName', label: 'Full Name', type: 'text', icon: 'users', placeholder: 'e.g. Meera Krishnan' },
  { key: 'email', label: 'Email', type: 'email', placeholder: 'guide@branch.com' },
  { key: 'phone', label: 'Phone (optional)', type: 'text', placeholder: '+91 98...' },
  { key: 'category', label: 'Category', type: 'text' },
  { section: 'Qualifications', key: 'languages', label: 'Languages', type: 'tags' },
  { key: 'yearsExp', label: 'Years Experience', type: 'number', min: 0, max: 60 },
  { key: 'specs', label: 'Specialisations', type: 'tags', colSpan: 2 },
];

export function BranchSubmitGuideDialog({
  open, form, isPending, onClose, onChange, onSubmit,
}: {
  open: boolean;
  form: BranchGuideCandidateForm;
  isPending: boolean;
  onClose: () => void;
  onChange: (next: BranchGuideCandidateForm) => void;
  onSubmit: () => void;
}) {
  return (
    <DynamicFormDialog
      open={open} onClose={onClose} title="Submit Guide Candidate" size="md"
      form={form} fields={CANDIDATE_FIELDS} submitLabel="Submit Candidate" pendingLabel="Submitting..."
      isPending={isPending} submitDisabled={!form.fullName.trim() || !form.email.trim()}
      onChange={onChange} onSubmit={onSubmit}
    />
  );
}

const AVAIL_FIELDS: DynamicFieldConfig<GuideAvailabilityForm>[] = [
  {
    key: 'dayOfWeek',
    label: 'Day of Week',
    type: 'select',
    colSpan: 2,
    options: WEEKDAY_NAMES.map((day, idx) => ({ value: String(idx), label: day })),
  },
  { key: 'startLocal', label: 'Start (Local)', type: 'text', placeholder: '09:00' },
  { key: 'endLocal', label: 'End (Local)', type: 'text', placeholder: '17:00' },
  { key: 'timezone', label: 'Timezone', type: 'text', icon: 'globe', placeholder: 'Asia/Kolkata', colSpan: 2 },
];

export function BranchAvailabilityDialog({
  guide, form, isPending, onClose, onChange, onSubmit,
}: {
  guide: GuideRecord | null;
  form: GuideAvailabilityForm;
  isPending: boolean;
  onClose: () => void;
  onChange: (next: GuideAvailabilityForm) => void;
  onSubmit: () => void;
}) {
  return (
    <DynamicFormDialog
      open={Boolean(guide)} onClose={onClose} title={`Set Availability · ${guide?.user?.fullName ?? guide?.fullName ?? ''}`}
      size="sm" form={form} fields={AVAIL_FIELDS} submitLabel="Save Window" pendingLabel="Saving..."
      isPending={isPending} onChange={(next) => onChange({ ...next, dayOfWeek: Number(next.dayOfWeek) })} onSubmit={onSubmit}
    />
  );
}

export function BranchDestChangeDialog({
  open, destinations, targetDestId, changeNote, isPending,
  onClose, onChangeDestId, onChangeNote, onSubmit,
}: {
  open: boolean;
  destinations: GuideDestinationOption[];
  targetDestId: string;
  changeNote: string;
  isPending: boolean;
  onClose: () => void;
  onChangeDestId: (id: string) => void;
  onChangeNote: (note: string) => void;
  onSubmit: () => void;
}) {
  const destOptions = useMemo(() => destinations.map((d) => ({ value: d.id, label: d.title })), [destinations]);

  return (
    <FormDialog
      open={open} onClose={onClose} title="Propose Destination Correction" size="sm"
      submitLabel="Submit Proposal" pendingLabel="Submitting..."
      isPending={isPending} submitDisabled={!targetDestId || !changeNote.trim()} onSubmit={onSubmit}
    >
      <ControlledSelect label="Central Destination" value={targetDestId} placeholder="Select destination..." options={destOptions} onValueChange={onChangeDestId} />
      <ControlledInput label="Correction Note" value={changeNote} placeholder="Describe suggested updates to central catalog entry..." onValueChange={onChangeNote} />
    </FormDialog>
  );
}
