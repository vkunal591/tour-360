import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { RequirePermissions } from '../../common/decorators/auth.decorators';
import { MediaService } from './media.service';

@ApiTags('media')
@ApiBearerAuth()
@Controller()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Get('admin/media')
  listAdminMedia(@Query('ownerType') ownerType?: string, @Query('ownerId') ownerId?: string) {
    return this.mediaService.listMedia(ownerType, ownerId);
  }

  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/media/presign')
  presignAdminMedia(
    @Body()
    body: {
      ownerType: string;
      ownerId: string;
      assetType: string;
      fileName: string;
      contentType: string;
      fileSize: number;
      stereoLayout?: 'mono' | 'top_bottom' | 'side_by_side';
    },
  ) {
    return this.mediaService.createPresignedUpload(body);
  }

  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/media/:id/complete')
  completeAdminMedia(@Param('id') id: string) {
    return this.mediaService.completePresignedUpload(id);
  }

  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Patch('admin/media/:id')
  updateAdminMedia(@Param('id') id: string, @Body() body: { metadata?: unknown }) { return this.mediaService.updateMedia(id, body); }

  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Delete('admin/media/:id')
  deleteAdminMedia(@Param('id') id: string) { return this.mediaService.deleteMedia(id); }

  @RequirePermissions(PERMISSIONS.DESTINATION_SUBMIT)
  @Post('branch/media/presign')
  presignBranchMedia(
    @Body()
    body: {
      ownerType: string;
      ownerId: string;
      assetType: string;
      fileName: string;
      contentType: string;
      fileSize: number;
      stereoLayout?: 'mono' | 'top_bottom' | 'side_by_side';
    },
  ) {
    return this.mediaService.createPresignedUpload(body);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_SUBMIT)
  @Post('branch/media/:id/complete')
  completeBranchMedia(@Param('id') id: string) {
    return this.mediaService.completePresignedUpload(id);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_SUBMIT)
  @Delete('branch/media/:id')
  deleteBranchMedia(@Param('id') id: string) {
    return this.mediaService.deleteMedia(id);
  }
}
