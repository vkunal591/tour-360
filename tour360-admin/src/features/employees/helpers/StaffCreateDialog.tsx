'use client';

import React, { useMemo } from 'react';
import { AdminRoleRecord, SCOPE_LEVELS, ScopeLevel } from '@tour360/shared-contracts';
import { ControlledInput, ControlledSelect } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { BranchOption, EmployeeFormState, EmployeeGeoNode } from '../employees.model';

interface StaffCreateDialogProps {
  open: boolean;
  title: string;
  submitLabel: string;
  form: EmployeeFormState;
  showScopeAndRoles?: boolean;
  branches?: BranchOption[];
  geoNodes?: EmployeeGeoNode[];
  roles?: AdminRoleRecord[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: EmployeeFormState) => void;
  onSubmit: () => void;
}

export function StaffCreateDialog({
  open, title, submitLabel, form, showScopeAndRoles = false,
  branches = [], geoNodes = [], roles = [], isPending,
  onClose, onChange, onSubmit,
}: StaffCreateDialogProps) {
  const update = (patch: Partial<EmployeeFormState>) => onChange({ ...form, ...patch });
  const scopeOptions = useMemo(() => SCOPE_LEVELS.map((lvl) => ({ value: lvl, label: lvl })), []);
  const branchOptions = useMemo(() => branches.map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })), [branches]);
  const geoOptions = useMemo(
    () => geoNodes.filter((n) => n.nodeType === form.orgScopeLevel).map((n) => ({ value: n.id, label: n.name })),
    [geoNodes, form.orgScopeLevel],
  );

  return (
    <FormDialog
      open={open} onClose={onClose} title={title} size={showScopeAndRoles ? 'md' : 'sm'}
      submitLabel={submitLabel} isPending={isPending} submitDisabled={!form.fullName.trim() || !form.email.trim()}
      onSubmit={onSubmit}
    >
      <div className={showScopeAndRoles ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'space-y-3'}>
        <ControlledInput label="Full Name" value={form.fullName} placeholder="e.g. Ananya Verma" onValueChange={(fullName) => update({ fullName })} />
        <ControlledInput type="email" label={showScopeAndRoles ? 'Email' : 'Work Email'} value={form.email} placeholder="name@tour360.com" onValueChange={(email) => update({ email })} />
        <ControlledInput label="Phone (optional)" value={form.phone} placeholder="+91 98..." onValueChange={(phone) => update({ phone })} />
        <ControlledInput type="password" label="Initial Password" value={form.password} placeholder="Defaults to Tour360!Staff2026" onValueChange={(password) => update({ password })} />
      </div>

      {showScopeAndRoles && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ControlledSelect label="Org Scope Level" value={form.orgScopeLevel} options={scopeOptions} onValueChange={(val) => update({ orgScopeLevel: val as ScopeLevel })} />
            {form.orgScopeLevel === 'branch' && (
              <ControlledSelect label="Branch Assignment" value={form.branchId} placeholder="Select branch..." options={branchOptions} onValueChange={(branchId) => update({ branchId })} />
            )}
            {['country', 'state', 'city'].includes(form.orgScopeLevel) && (
              <ControlledSelect
                label="Geo Territory Node"
                value={form.orgScopeLevel === 'country' ? form.countryId : form.orgScopeLevel === 'state' ? form.stateId : form.cityId}
                placeholder={`Select ${form.orgScopeLevel}...`}
                options={geoOptions}
                onValueChange={(val) => {
                  if (form.orgScopeLevel === 'country') update({ countryId: val });
                  else if (form.orgScopeLevel === 'state') update({ stateId: val });
                  else update({ cityId: val });
                }}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-text-secondary">Initial RBAC Roles</span>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-border bg-canvas p-2.5 sm:grid-cols-2">
              {roles.map((r) => {
                const checked = form.roleIds.includes(r.id);
                return (
                  <label key={r.id} className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={checked} onChange={() => update({ roleIds: checked ? form.roleIds.filter((id) => id !== r.id) : [...form.roleIds, r.id] })} />
                    <span className="text-text-primary">{r.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </>
      )}
    </FormDialog>
  );
}
