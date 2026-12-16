'use client';

import React, { useMemo } from 'react';
import { AdminRoleRecord, SCOPE_LEVELS, ScopeLevel } from '@tour360/shared-contracts';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { FormDialog } from '@/components/ui/FormDialog';
import type { BranchOption, EmployeeFormState, StaffRow } from '../employees.model';

export function StaffEditDialog({
  open, target, form, showScopeFields = false, branches = [], isPending,
  onClose, onChange, onSave,
}: {
  open: boolean;
  target: StaffRow | null;
  form: EmployeeFormState;
  showScopeFields?: boolean;
  branches?: BranchOption[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: EmployeeFormState) => void;
  onSave: () => void;
}) {
  const fields = useMemo<DynamicFieldConfig<EmployeeFormState>[]>(() => {
    const base: DynamicFieldConfig<EmployeeFormState>[] = [
      { key: 'fullName', label: 'Full Name', type: 'text', colSpan: 2 },
      { key: 'phone', label: 'Phone', type: 'text', colSpan: 2 },
    ];
    if (!showScopeFields) return base;
    return [
      ...base,
      {
        key: 'orgScopeLevel',
        label: 'Org Scope Level',
        type: 'select',
        colSpan: 2,
        options: SCOPE_LEVELS.map((lvl) => ({ value: lvl, label: lvl })),
      },
      {
        key: 'branchId',
        label: 'Operating Branch',
        type: 'select',
        colSpan: 2,
        placeholder: 'Select branch...',
        hidden: (f) => f.orgScopeLevel !== 'branch',
        options: branches.map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })),
      },
    ];
  }, [showScopeFields, branches]);

  return (
    <DynamicFormDialog
      open={open && Boolean(target)}
      onClose={onClose}
      title={`Edit Employee · ${target?.fullName ?? ''}`}
      size="sm"
      columns={1}
      form={form}
      fields={fields}
      submitLabel="Save Changes"
      isPending={isPending}
      onChange={(next) => onChange({ ...next, orgScopeLevel: next.orgScopeLevel as ScopeLevel })}
      onSubmit={onSave}
    />
  );
}

export function StaffRolesDialog({
  open, target, roles, selectedRoleIds, isPending,
  onClose, onChangeRoleIds, onSave,
}: {
  open: boolean;
  target: StaffRow | null;
  roles: AdminRoleRecord[];
  selectedRoleIds: string[];
  isPending: boolean;
  onClose: () => void;
  onChangeRoleIds: (ids: string[]) => void;
  onSave: () => void;
}) {
  return (
    <FormDialog
      open={open && Boolean(target)}
      onClose={onClose}
      title={`Assign Roles · ${target?.fullName ?? ''}`}
      size="sm"
      submitLabel="Save Roles"
      isPending={isPending}
      onSubmit={onSave}
    >
      <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-canvas p-3">
        {roles.map((r) => {
          const checked = selectedRoleIds.includes(r.id);
          return (
            <label key={r.id} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={checked} onChange={() => onChangeRoleIds(checked ? selectedRoleIds.filter((id) => id !== r.id) : [...selectedRoleIds, r.id])} />
              <span className="font-medium text-text-primary">{r.name}</span>
              <span className="text-[10px] text-text-muted">({r.scopeLevel})</span>
            </label>
          );
        })}
      </div>
    </FormDialog>
  );
}
