import { Injectable, Optional } from '@nestjs/common';
import {
  RoleCreateValues,
  RolePermissionsUpdateValues,
  StaffRoleAssignValues,
} from '@tour360/shared-contracts';
import { PrismaService } from '../../core/database/prisma.service';
import { CustomersDirectoryService } from './helpers/customers-directory.service';
import { DirectoryService } from './helpers/directory.service';
import { PermissionResolutionService } from './helpers/permission-resolution.service';
import {
  AccountStatus,
  CreateAdminStaffInput,
  UpdateAdminStaffInput,
} from './rbac.model';
import { RolesService } from './helpers/roles.service';

@Injectable()
export class AdminRbacService {
  private readonly roles: RolesService;
  private readonly directory: DirectoryService;
  private readonly customers: CustomersDirectoryService;

  constructor(
    prisma: PrismaService,
    permissionResolution: PermissionResolutionService,
    @Optional() roles?: RolesService,
    @Optional() directory?: DirectoryService,
    @Optional() customers?: CustomersDirectoryService,
  ) {
    this.roles = roles ?? new RolesService(prisma, permissionResolution);
    this.directory = directory ?? new DirectoryService(prisma, permissionResolution);
    this.customers = customers ?? new CustomersDirectoryService(prisma, permissionResolution);
  }

  listPermissions() {
    return this.roles.listPermissions();
  }

  listRoles() {
    return this.roles.listRoles();
  }

  createRole(input: RoleCreateValues) {
    return this.roles.createRole(input);
  }

  updateRolePermissions(roleId: string, input: RolePermissionsUpdateValues) {
    return this.roles.updateRolePermissions(roleId, input);
  }

  deleteRole(roleId: string) {
    return this.roles.deleteRole(roleId);
  }

  assignStaffRoles(userId: string, input: StaffRoleAssignValues) {
    return this.roles.assignStaffRoles(userId, input);
  }

  listAdminStaff() {
    return this.directory.listAdminStaff();
  }

  createAdminStaff(body: CreateAdminStaffInput) {
    return this.directory.createAdminStaff(body);
  }

  updateAdminStaff(staffId: string, body: UpdateAdminStaffInput) {
    return this.directory.updateAdminStaff(staffId, body);
  }

  listCustomers() {
    return this.customers.listCustomers();
  }

  getCustomerDetail(customerId: string) {
    return this.customers.getCustomerDetail(customerId);
  }

  updateCustomerStatus(customerId: string, status: AccountStatus) {
    return this.customers.updateCustomerStatus(customerId, status);
  }

  listAllPlatformAccounts() {
    return this.customers.listAllPlatformAccounts();
  }
}
