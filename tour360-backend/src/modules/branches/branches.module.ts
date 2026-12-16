import { Module } from '@nestjs/common';
import { BranchDirectoryService } from './helpers/branch-directory.service';
import { BranchOperationsService } from './helpers/branch-operations.service';
import { BranchesController } from './branches.controller';
import { BranchesService } from './branches.service';
import { FranchiseService } from './helpers/franchise.service';

@Module({
  controllers: [BranchesController],
  providers: [
    BranchDirectoryService,
    FranchiseService,
    BranchOperationsService,
    BranchesService,
  ],
  exports: [BranchesService],
})
export class BranchesModule {}
