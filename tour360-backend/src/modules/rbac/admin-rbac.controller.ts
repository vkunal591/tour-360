import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  PERMISSIONS,
  RoleCreateValues,
  RolePermissionsUpdateValues,
  StaffRoleAssignValues,
} from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import { RequirePermissions } from '../../core/common/decorators/auth.decorators';
import { AdminRbacService } from './admin-rbac.service';
import {
  AccountStatus,
  CreateAdminStaffInput,
  UpdateAdminStaffInput,
} from './rbac.model';

@ApiTags('admin-rbac')
@ApiBearerAuth()
@Controller('admin')
export class AdminRbacController extends BaseController {
  constructor(private readonly rbacService: AdminRbacService) {
    super();
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('permissions')
  listPermissions() {
    return this.rbacService.listPermissions();
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('roles')
  listRoles() {
    return this.rbacService.listRoles();
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Post('roles')
  createRole(@Body() body: RoleCreateValues) {
    return this.rbacService.createRole(body);
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Put('roles/:id/permissions')
  updateRolePermissions(
    @Param('id') id: string,
    @Body() body: RolePermissionsUpdateValues,
  ) {
    return this.rbacService.updateRolePermissions(id, body);
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Delete('roles/:id')
  deleteRole(@Param('id') id: string) {
    return this.rbacService.deleteRole(id);
  }

  @RequirePermissions(PERMISSIONS.CUSTOMER_READ)
  @Get('customers')
  listCustomers() {
    return this.rbacService.listCustomers();
  }

  @RequirePermissions(PERMISSIONS.CUSTOMER_READ)
  @Get('customers/:id')
  getCustomerDetail(@Param('id') id: string) {
    return this.rbacService.getCustomerDetail(id);
  }

  @RequirePermissions(PERMISSIONS.CUSTOMER_UPDATE)
  @Patch('customers/:id/status')
  updateCustomerStatus(
    @Param('id') id: string,
    @Body() body: { status: AccountStatus },
  ) {
    return this.rbacService.updateCustomerStatus(id, body.status);
  }

  @RequirePermissions(PERMISSIONS.CUSTOMER_READ)
  @Get('users')
  listAllPlatformAccounts() {
    return this.rbacService.listAllPlatformAccounts();
  }

  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  @Get('staff')
  listAdminStaff() {
    return this.rbacService.listAdminStaff();
  }

  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  @Post('staff')
  createAdminStaff(@Body() body: CreateAdminStaffInput) {
    return this.rbacService.createAdminStaff(body);
  }

  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  @Patch('staff/:id')
  updateAdminStaff(@Param('id') id: string, @Body() body: UpdateAdminStaffInput) {
    return this.rbacService.updateAdminStaff(id, body);
  }

  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Patch('staff/:id/roles')
  assignStaffRoles(@Param('id') id: string, @Body() body: StaffRoleAssignValues) {
    return this.rbacService.assignStaffRoles(id, body);
  }
}
