'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AdminRoleRecord,
  ENDPOINTS,
  PERMISSIONS,
  PERMISSION_MODULES,
  PermissionKey,
  QUERY_KEYS,
  RoleCreateValues,
  SCOPE_LEVELS,
  TOAST_KEYS,
  roleCreateSchema,
} from '@tour360/shared-contracts';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

export default function AdminRolesPermissionsPage() {
  const { t, getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const { data: liveRoles = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.adminRoles,
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoleCreateValues>({
    resolver: zodResolver(roleCreateSchema),
    defaultValues: {
      scopeLevel: 'branch',
      permissions: [PERMISSIONS.BRANCH_READ],
    },
  });

  const togglePermission = (perm: PermissionKey) => {
    if (!selectedRole || selectedRole.isSystem) return;
    setRoles((prev) =>
      prev.map((role) => {
        if (role.id !== selectedRole.id) return role;
        const exists = role.permissions.includes(perm);
        return {
          ...role,
          permissions: exists
            ? role.permissions.filter((p) => p !== perm)
            : [...role.permissions, perm],
        };
      }),
    );
  };

  const savePermissionsMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRole) return;
      await apiClient.put(ENDPOINTS.ADMIN.ROLE_PERMISSIONS(selectedRole.id), {
        permissions: selectedRole.permissions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminRoles });
      pushToast({ variant: 'success', message: t(TOAST_KEYS.ADMIN_PERMISSIONS_UPDATED) });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const createRoleMutation = useMutation({
    mutationFn: async (values: RoleCreateValues) => {
      const res = await apiClient.post<AdminRoleRecord>(ENDPOINTS.ADMIN.ROLES, values);
      return res.data;
    },
    onSuccess: (newRole) => {
      setSelectedRoleId(newRole.id);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminRoles });
      reset({
        name: '',
        slug: '',
        scopeLevel: 'branch',
        description: '',
        permissions: [PERMISSIONS.BRANCH_READ],
      });
      pushToast({ variant: 'success', message: t(TOAST_KEYS.ADMIN_ROLE_CREATED) });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: string) => {
      await apiClient.delete(ENDPOINTS.ADMIN.ROLE_DETAIL(roleId));
    },
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminRoles });
      pushToast({ variant: 'success', message: 'Custom role deleted.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          {t('admin.rolesPermissions')}
        </h1>
        <p className="text-xs text-text-muted">
          Create custom roles and toggle granular API capability permissions dynamically. Saved changes invalidate Redis caches immediately.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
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
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selectedRole?.id === role.id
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
            onSubmit={handleSubmit((v) => createRoleMutation.mutate(v))}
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
              disabled={createRoleMutation.isPending}
              className="w-full rounded-lg bg-primary py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {t('admin.createRole')}
            </button>
          </form>
        </div>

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
                      onClick={() => setDeleteTarget(selectedRole)}
                      className="rounded-lg border border-danger/40 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-bg"
                    >
                      Delete Role
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => savePermissionsMutation.mutate()}
                    disabled={selectedRole.isSystem || savePermissionsMutation.isPending}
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
                      {group.permissions.map((perm) => {
                        const checked = selectedRole.permissions.includes(perm);
                        return (
                          <label
                            key={perm}
                            className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-elevated"
                          >
                            <span className="font-mono text-text-primary">{perm}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={selectedRole.isSystem}
                              onChange={() => togglePermission(perm)}
                              className="h-4 w-4 accent-[#1677FF]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-text-muted">Select a role to view and edit capabilities.</p>
          )}
        </div>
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
