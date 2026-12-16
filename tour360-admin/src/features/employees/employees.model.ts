import type { ScopeLevel } from '@tour360/shared-contracts';

export interface StaffRow {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  orgScopeLevel?: ScopeLevel;
  branchId?: string | null;
  countryId?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  status: 'active' | 'suspended';
  createdAtUtc: string;
  branch?: { id: string; name: string; branchCode: string } | null;
  roles: Array<{ id: string; slug: string; name: string }>;
}

export interface BranchOption {
  id: string;
  name: string;
  branchCode: string;
}

export interface EmployeeGeoNode {
  id: string;
  nodeType: 'country' | 'state' | 'city';
  name: string;
}

export interface EmployeeFormState {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  orgScopeLevel: ScopeLevel;
  branchId: string;
  countryId: string;
  stateId: string;
  cityId: string;
  roleIds: string[];
}

export const EMPTY_EMPLOYEE_FORM: EmployeeFormState = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  orgScopeLevel: 'global',
  branchId: '',
  countryId: '',
  stateId: '',
  cityId: '',
  roleIds: [],
};
