import { Module } from '@nestjs/common';
import { AdminRbacController } from './admin-rbac.controller';
import { AdminRbacService } from './admin-rbac.service';
import { CustomersDirectoryService } from './helpers/customers-directory.service';
import { DirectoryService } from './helpers/directory.service';
import { PermissionResolutionService } from './helpers/permission-resolution.service';
import { RolesService } from './helpers/roles.service';

@Module({
  controllers: [AdminRbacController],
  providers: [
    PermissionResolutionService,
    RolesService,
    DirectoryService,
    CustomersDirectoryService,
    AdminRbacService,
  ],
  exports: [PermissionResolutionService],
})
export class RbacModule {}
