'use client';

import React, { useMemo } from 'react';
import { AdminRoleRecord, SCOPE_LEVELS, ScopeLevel } from '@tour360/shared-contracts';
import { ControlledSelect } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { DirectoryUserRow, UserBranchOption } from '../users.model';

interface AssignStaffRolesDialogProps {
  target: DirectoryUserRow | null;
  roles: AdminRoleRecord[];
  branches: UserBranchOption[];
  selectedRoleIds: string[];
  scopeLevel: ScopeLevel;
  branchId: string;
  isPending: boolean;
  onClose: () => void;
  onChangeScope: (lvl: ScopeLevel) => void;
  onChangeBranchId: (id: string) => void;
  onToggleRole: (id: string) => void;
  onSave: () => void;
}

export function AssignStaffRolesDialog({
  target, roles, branches, selectedRoleIds, scopeLevel, branchId, isPending,
  onClose, onChangeScope, onChangeBranchId, onToggleRole, onSave,
}: AssignStaffRolesDialogProps) {
  const scopeOptions = useMemo(() => SCOPE_LEVELS.map((lvl) => ({ value: lvl, label: lvl.toUpperCase() })), []);
  const branchOptions = useMemo(() => branches.map((b) => ({ value: b.id, label: `${b.name} (${b.branchCode})` })), [branches]);

  return (
    <FormDialog
      open={Boolean(target)}
      onClose={onClose}
      title={`Assign Staff Roles · ${target?.fullName ?? ''}`}
      size="md"
      submitLabel="Save Staff Roles"
      pendingLabel="Saving..."
      isPending={isPending}
      submitDisabled={selectedRoleIds.length === 0 || (scopeLevel === 'branch' && !branchId)}
      onSubmit={onSave}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <ControlledSelect
          label="Org Scope Level"
          value={scopeLevel}
          options={scopeOptions}
          onValueChange={(val) => onChangeScope(val as ScopeLevel)}
        />
        {scopeLevel === 'branch' && (
          <ControlledSelect
            label="Operating Branch"
            value={branchId}
            placeholder="Select Branch..."
            options={branchOptions}
            onValueChange={onChangeBranchId}
          />
        )}
      </div>

      <div>
        <p className="mb-2 font-semibold text-text-secondary">Select Roles</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {roles.map((r) => (
            <label key={r.id} className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-canvas/40 px-3 py-2">
              <span className="font-medium text-text-primary">{r.name}</span>
              <input
                type="checkbox"
                checked={selectedRoleIds.includes(r.id)}
                onChange={() => onToggleRole(r.id)}
                className="h-4 w-4 accent-primary"
              />
            </label>
          ))}
        </div>
      </div>
    </FormDialog>
  );
}
