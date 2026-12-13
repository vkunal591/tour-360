import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { StreamingService } from './streaming.service';

@ApiTags('streaming-and-vr')
@Controller()
export class StreamingController {
  constructor(private readonly streamingService: StreamingService) {}

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Post('sessions/:id/start')
  startSession(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
  ) {
    return this.streamingService.startSession(sessionId, principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Post('sessions/:id/end')
  endSession(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body?: { recordingAssetId?: string },
  ) {
    return this.streamingService.endSession(sessionId, principal, body);
  }

  @ApiBearerAuth()
  @Post('sessions/:id/join')
  joinSession(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body?: { handoffCode?: string },
  ) {
    return this.streamingService.joinSession(sessionId, principal, body);
  }

  @ApiBearerAuth()
  @Post('sessions/:id/vr-handoff')
  createVrHandoff(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
  ) {
    return this.streamingService.createVrHandoff(sessionId, principal);
  }

  @ApiBearerAuth()
  @Get('sessions/:id/participants')
  getParticipants(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
  ) {
    return this.streamingService.getParticipants(sessionId, principal);
  }

  @ApiBearerAuth()
  @Get('sessions/:id/playback')
  getPlayback(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
  ) {
    return this.streamingService.getPlayback(sessionId, principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Post('sessions/:id/hotspots/trigger')
  triggerHotspot(
    @Param('id') sessionId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      hotspotId: string;
      title: string;
      description?: string;
      historicalFact?: string | null;
      pitch?: number;
      yaw?: number;
    },
  ) {
    return this.streamingService.triggerHotspotSpotlight(sessionId, principal, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Post('admin/hotspots')
  createHotspot(
    @Body()
    body: {
      tourPackageId: string;
      mediaAssetId?: string;
      pitch: number;
      yaw: number;
      worldX?: number;
      worldY?: number;
      worldZ?: number;
      timestampSec?: number;
      title: string;
      description: string;
      linkedMediaUrl?: string;
      historicalFact?: string;
    },
  ) {
    return this.streamingService.createHotspot(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Get('admin/hotspots')
  listHotspots() { return this.streamingService.listHotspots(); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Patch('admin/hotspots/:id')
  updateHotspot(@Param('id') id: string, @Body() body: Record<string, unknown>) { return this.streamingService.updateHotspot(id, body); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Delete('admin/hotspots/:id')
  deleteHotspot(@Param('id') id: string) { return this.streamingService.deleteHotspot(id); }

  @Public()
  @HttpCode(200)
  @Post('internal/streaming/auth')
  validateStreamKey(
    @Body()
    body: {
      path?: string;
      action?: string;
      query?: string;
      password?: string;
    },
  ) {
    return this.streamingService.validateStreamKey(body);
  }
}
