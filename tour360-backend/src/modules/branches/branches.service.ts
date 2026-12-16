import { Injectable, Optional } from '@nestjs/common';
import { DestinationSubmissionValues } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { BranchDirectoryService } from './helpers/branch-directory.service';
import { BranchOperationsService } from './helpers/branch-operations.service';
import {
  CreateBranchEmployeeInput,
  CreateBranchInput,
  CreateFranchiseInput,
  UpdateBranchEmployeeInput,
} from './branches.model';
import { FranchiseService } from './helpers/franchise.service';

@Injectable()
export class BranchesService {
  private readonly directory: BranchDirectoryService;
  private readonly franchise: FranchiseService;
  private readonly operations: BranchOperationsService;

  constructor(
    prisma: PrismaService,
    @Optional() directory?: BranchDirectoryService,
    @Optional() franchise?: FranchiseService,
    @Optional() operations?: BranchOperationsService,
  ) {
    this.directory = directory ?? new BranchDirectoryService(prisma);
    this.franchise = franchise ?? new FranchiseService(prisma);
    this.operations = operations ?? new BranchOperationsService(prisma);
  }

  listBranches() {
    return this.directory.listBranches();
  }

  createBranch(body: CreateBranchInput) {
    return this.directory.createBranch(body);
  }

  approveBranch(branchId: string) {
    return this.directory.approveBranch(branchId);
  }

  listFranchises() {
    return this.franchise.listFranchises();
  }

  createFranchise(body: CreateFranchiseInput) {
    return this.franchise.createFranchise(body);
  }

  approveFranchise(franchiseId: string) {
    return this.franchise.approveFranchise(franchiseId);
  }

  getBranchDashboard(principal: AuthenticatedPrincipal) {
    return this.directory.getBranchDashboard(principal);
  }

  getBranchProfile(principal: AuthenticatedPrincipal) {
    return this.directory.getBranchProfile(principal);
  }

  listBranchEmployees(principal: AuthenticatedPrincipal) {
    return this.operations.listBranchEmployees(principal);
  }

  createBranchEmployee(
    principal: AuthenticatedPrincipal,
    body: CreateBranchEmployeeInput,
  ) {
    return this.operations.createBranchEmployee(principal, body);
  }

  updateBranchEmployee(
    principal: AuthenticatedPrincipal,
    staffId: string,
    body: UpdateBranchEmployeeInput,
  ) {
    return this.operations.updateBranchEmployee(principal, staffId, body);
  }

  submitDestinationFromBranch(
    principal: AuthenticatedPrincipal,
    body: DestinationSubmissionValues,
  ) {
    return this.operations.submitDestinationFromBranch(principal, body);
  }
}
