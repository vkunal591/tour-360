'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  AdminRoleRecord,
  ENDPOINTS,
  PERMISSIONS,
  PermissionKey,
  QUERY_KEYS,
  RoleCreateValues,
  TOAST_KEYS,
  roleCreateSchema,
} from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminRolesQuery } from './users.api';
import { RolePermissionsMatrix } from './helpers/RolePermissionsMatrix';
import { RoleSidebar } from './helpers/RoleSidebar';

export function AdminRolesScreen() {
  const { t, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const { liveRoles, isLoading, error, refetch } = useAdminRolesQuery(accessToken);

  const [roles, setRoles] = useState<AdminRoleRecord[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<AdminRoleRecord | null>(null);

  useEffect(() => {
    setRoles(liveRoles);
    if (liveRoles.length > 0) {
      setSelectedRoleId((cur) => (liveRoles.some((r) => r.id === cur) ? cur : liveRoles[0].id));
    }
  }, [liveRoles]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RoleCreateValues>({
    resolver: safeZodResolver(roleCreateSchema),
    defaultValues: { scopeLevel: 'branch', permissions: [PERMISSIONS.BRANCH_READ] },
  });

  const togglePermission = (perm: PermissionKey) => {
    if (!selectedRole || selectedRole.isSystem) return;
    setRoles((prev) => prev.map((role) => {
      if (role.id !== selectedRole.id) return role;
      const exists = role.permissions.includes(perm);
      return {
        ...role,
        permissions: exists ? role.permissions.filter((p) => p !== perm) : [...role.permissions, perm],
      };
    }));
  };

  const savePermissionsMutation = useToastMutation({
    mutationFn: async () => {
      if (!selectedRole) return;
      await apiClient.put(ENDPOINTS.ADMIN.ROLE_PERMISSIONS(selectedRole.id), { permissions: selectedRole.permissions });
    },
    invalidateKeys: [QUERY_KEYS.adminRoles],
    successMessage: t(TOAST_KEYS.ADMIN_PERMISSIONS_UPDATED),
  });

  const createRoleMutation = useToastMutation({
    mutationFn: async (values: RoleCreateValues) =>
      (await apiClient.post<AdminRoleRecord>(ENDPOINTS.ADMIN.ROLES, values)).data,
    invalidateKeys: [QUERY_KEYS.adminRoles],
    successMessage: t(TOAST_KEYS.ADMIN_ROLE_CREATED),
    onSuccess: (newRole) => {
      setSelectedRoleId(newRole.id);
      reset({ name: '', slug: '', scopeLevel: 'branch', description: '', permissions: [PERMISSIONS.BRANCH_READ] });
    },
  });

  const deleteRoleMutation = useToastMutation({
    mutationFn: (roleId: string) => apiClient.delete(ENDPOINTS.ADMIN.ROLE_DETAIL(roleId)),
    invalidateKeys: [QUERY_KEYS.adminRoles],
    successMessage: 'Custom role deleted.',
    onSuccess: () => setDeleteTarget(null),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">{t('admin.rolesPermissions')}</h1>
        <p className="text-xs text-text-muted">Create custom roles and toggle granular API capability permissions dynamically. Saved changes invalidate Redis caches immediately.</p>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs text-danger">
          <span>{getErrorMessage(error)}</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline">Retry</button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <RoleSidebar
          roles={roles}
          selectedRoleId={selectedRole?.id}
          isLoading={isLoading}
          isCreating={createRoleMutation.isPending}
          register={register}
          errors={errors}
          handleSubmit={handleSubmit}
          onSelectRole={setSelectedRoleId}
          onCreateRole={(v) => createRoleMutation.mutate(v)}
        />
        <RolePermissionsMatrix
          selectedRole={selectedRole}
          isSaving={savePermissionsMutation.isPending}
          onTogglePermission={togglePermission}
          onRequestDelete={setDeleteTarget}
          onSavePermissions={() => savePermissionsMutation.mutate()}
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteRoleMutation.mutate(deleteTarget.id)}
        title={`Delete Role · ${deleteTarget?.name ?? ''}`}
        description="Deleting this custom role immediately invalidates cached permissions for assigned staff members."
        confirmLabel="Delete Role"
        variant="danger"
        isPending={deleteRoleMutation.isPending}
      />
    </div>
  );
}
