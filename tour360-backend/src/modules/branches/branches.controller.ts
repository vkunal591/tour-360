import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DestinationSubmissionValues, PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  RequireBranchOwnership,
  RequirePermissions,
} from '../../core/common/decorators/auth.decorators';
import {
  CreateBranchEmployeeInput,
  CreateBranchInput,
  CreateFranchiseInput,
  UpdateBranchEmployeeInput,
} from './branches.model';
import { BranchesService } from './branches.service';

@ApiTags('branches')
@ApiBearerAuth()
@Controller()
export class BranchesController extends BaseController {
  constructor(private readonly branchesService: BranchesService) {
    super();
  }

  @RequirePermissions(PERMISSIONS.BRANCH_READ)
  @Get('admin/branches')
  listBranches() {
    return this.branchesService.listBranches();
  }

  @RequirePermissions(PERMISSIONS.BRANCH_CREATE)
  @Post('admin/branches')
  createBranch(@Body() body: CreateBranchInput) {
    return this.branchesService.createBranch(body);
  }

  @RequirePermissions(PERMISSIONS.BRANCH_UPDATE)
  @Post('admin/branches/:id/approve')
  approveBranch(@Param('id') id: string) {
    return this.branchesService.approveBranch(id);
  }

  @RequirePermissions(PERMISSIONS.FRANCHISE_APPROVE)
  @Get('admin/franchises')
  listFranchises() {
    return this.branchesService.listFranchises();
  }

  @RequirePermissions(PERMISSIONS.FRANCHISE_APPROVE)
  @Post('admin/franchises')
  createFranchise(@Body() body: CreateFranchiseInput) {
    return this.branchesService.createFranchise(body);
  }

  @RequirePermissions(PERMISSIONS.FRANCHISE_APPROVE)
  @Post('admin/franchises/:id/approve')
  approveFranchise(@Param('id') id: string) {
    return this.branchesService.approveFranchise(id);
  }

  @RequirePermissions(PERMISSIONS.BOOKING_READ)
  @Get('branch/dashboard')
  getBranchDashboard(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.branchesService.getBranchDashboard(principal);
  }

  @RequirePermissions(PERMISSIONS.BRANCH_READ)
  @Get('branch/profile')
  getMyBranchProfile(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.branchesService.getBranchProfile(principal);
  }

  @RequirePermissions(PERMISSIONS.BRANCH_READ)
  @Get('branch/employees')
  listBranchEmployees(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.branchesService.listBranchEmployees(principal);
  }

  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  @Post('branch/employees')
  createBranchEmployee(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreateBranchEmployeeInput,
  ) {
    return this.branchesService.createBranchEmployee(principal, body);
  }

  @RequirePermissions(PERMISSIONS.EMPLOYEE_MANAGE)
  @Patch('branch/employees/:id')
  updateBranchEmployee(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: UpdateBranchEmployeeInput,
  ) {
    return this.branchesService.updateBranchEmployee(principal, id, body);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_SUBMIT)
  @RequireBranchOwnership('company_owned')
  @Post('branch/destinations')
  submitBranchDestination(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: DestinationSubmissionValues,
  ) {
    return this.branchesService.submitDestinationFromBranch(principal, body);
  }
}
