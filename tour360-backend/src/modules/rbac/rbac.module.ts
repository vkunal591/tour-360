import { Module } from '@nestjs/common';
import { AdminRbacController } from './admin-rbac.controller';
import { AdminRbacService } from './admin-rbac.service';
import { PermissionResolutionService } from './permission-resolution.service';

@Module({
  controllers: [AdminRbacController],
  providers: [AdminRbacService, PermissionResolutionService],
  exports: [PermissionResolutionService],
})
export class RbacModule {}
