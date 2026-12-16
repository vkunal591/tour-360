'use client';

import React from 'react';
import { AdminRoleRecord, PERMISSION_MODULES, PermissionKey } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { useAppTranslation } from '@/lib/i18n';

interface RolePermissionsMatrixProps {
  selectedRole?: AdminRoleRecord;
  isSaving: boolean;
  onTogglePermission: (perm: PermissionKey) => void;
  onRequestDelete: (role: AdminRoleRecord) => void;
  onSavePermissions: () => void;
}

export function RolePermissionsMatrix({
  selectedRole,
  isSaving,
  onTogglePermission,
  onRequestDelete,
  onSavePermissions,
}: RolePermissionsMatrixProps) {
  const { t } = useAppTranslation();

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-xs lg:col-span-8">
      {selectedRole ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <AppIcon name="keyRound" size={18} className="text-primary" />
                <h2 className="text-base font-bold text-text-primary">{selectedRole.name}</h2>
                {selectedRole.isSystem && (
                  <span className="rounded-full bg-info-bg px-2.5 py-0.5 text-[11px] font-semibold text-info">
                    System Protected
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-text-muted">{selectedRole.description}</p>
            </div>
            <div className="flex items-center gap-2">
              {!selectedRole.isSystem && (
                <button
                  type="button"
                  onClick={() => onRequestDelete(selectedRole)}
                  className="rounded-lg border border-danger/40 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-bg"
                >
                  Delete Role
                </button>
              )}
              <button
                type="button"
                onClick={onSavePermissions}
                disabled={selectedRole.isSystem || isSaving}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {t('common.save')} Permissions
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {PERMISSION_MODULES.map((group) => (
              <div key={group.module} className="rounded-xl border border-border bg-canvas p-3.5">
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-text-secondary">
                  {t(group.labelKey)}
                </h3>
                <div className="space-y-1.5">
                  {group.permissions.map((perm) => (
                    <label key={perm} className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-elevated">
                      <span className="font-mono text-text-primary">{perm}</span>
                      <input
                        type="checkbox"
                        checked={selectedRole.permissions.includes(perm)}
                        disabled={selectedRole.isSystem}
                        onChange={() => onTogglePermission(perm)}
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="text-xs text-text-muted">Select a role to view and edit capabilities.</p>
      )}
    </div>
  );
}
