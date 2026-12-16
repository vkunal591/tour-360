import { Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
} from '../../core/common/decorators/auth.decorators';
import { MeService } from './me.service';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController extends BaseController {
  constructor(private readonly meService: MeService) {
    super();
  }

  @Get()
  getProfile(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.meService.getProfile(principal);
  }

  @Get('permissions')
  getResolvedPermissions(@CurrentUser() principal: AuthenticatedPrincipal) {
    return principal.resolved;
  }

  @Get('notifications')
  listNotifications(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.meService.listNotifications(principal);
  }

  @Patch('notifications/:id/read')
  markNotificationRead(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.meService.markNotificationRead(principal, id);
  }
}
