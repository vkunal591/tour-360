'use client';

import React from 'react';
import {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormRegister,
} from 'react-hook-form';
import { AdminRoleRecord, RoleCreateValues, SCOPE_LEVELS } from '@tour360/shared-contracts';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { useAppTranslation } from '@/lib/i18n';

interface RoleSidebarProps {
  roles: AdminRoleRecord[];
  selectedRoleId?: string;
  isLoading: boolean;
  isCreating: boolean;
  register: UseFormRegister<RoleCreateValues>;
  errors: FieldErrors<RoleCreateValues>;
  handleSubmit: UseFormHandleSubmit<RoleCreateValues>;
  onSelectRole: (id: string) => void;
  onCreateRole: (values: RoleCreateValues) => void;
}

export function RoleSidebar({
  roles,
  selectedRoleId,
  isLoading,
  isCreating,
  register,
  errors,
  handleSubmit,
  onSelectRole,
  onCreateRole,
}: RoleSidebarProps) {
  const { t } = useAppTranslation();

  return (
    <div className="space-y-5 lg:col-span-4">
      <div className="rounded-xl border border-border bg-surface p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-bold text-text-primary">Configured Roles</h2>
        {isLoading ? (
          <div className="h-32 animate-pulse rounded-lg bg-elevated/60" />
        ) : (
          <div className="space-y-2">
            {roles.map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => onSelectRole(role.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedRoleId === role.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-canvas hover:bg-elevated'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-text-primary">{role.name}</span>
                  <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-muted">
                    {role.scopeLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  {role.permissions.length} capabilities · {role.assignedStaffCount ?? 0} staff
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit(onCreateRole)}
        className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-xs"
      >
        <h2 className="text-sm font-bold text-text-primary">{t('admin.createRole')}</h2>
        <TextInputField
          label="Role Name"
          placeholder="e.g. Regional Content Reviewer"
          registration={register('name')}
          error={errors.name}
          required
        />
        <TextInputField
          label="Slug"
          placeholder="regional_content_reviewer"
          registration={register('slug')}
          error={errors.slug}
          required
        />
        <SelectField
          label="Scope Level"
          registration={register('scopeLevel')}
          options={SCOPE_LEVELS.map((lvl) => ({ value: lvl, label: lvl.toUpperCase() }))}
          error={errors.scopeLevel}
          required
        />
        <button
          type="submit"
          disabled={isCreating}
          className="w-full rounded-lg bg-primary py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {t('admin.createRole')}
        </button>
      </form>
    </div>
  );
}
