import { Injectable, Optional } from '@nestjs/common';
import { RedisService } from '../../core/cache/redis.service';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { signLiveKitJwt } from './helpers/livekit-token.helper';
import { HotspotsService } from './helpers/hotspots.service';
import { StreamAuthHelperService } from './helpers/stream-auth-helper.service';
import { StreamSessionService } from './helpers/stream-session.service';
import { StreamingGateway } from './helpers/streaming.gateway';
import {
  CreateHotspotInput,
  LiveKitTokenParams,
  TriggerHotspotSpotlightInput,
  UpdateHotspotInput,
  ValidateStreamKeyInput,
} from './streaming.model';
import { VrPlaybackService } from './helpers/vr-playback.service';

@Injectable()
export class StreamingService {
  private readonly authHelper: StreamAuthHelperService;
  private readonly sessionService: StreamSessionService;
  private readonly vrPlayback: VrPlaybackService;
  private readonly hotspots: HotspotsService;

  constructor(
    prisma: PrismaService,
    redis: RedisService,
    gateway: StreamingGateway,
    @Optional() authHelper?: StreamAuthHelperService,
    @Optional() sessionService?: StreamSessionService,
    @Optional() vrPlayback?: VrPlaybackService,
    @Optional() hotspots?: HotspotsService,
  ) {
    this.authHelper = authHelper ?? new StreamAuthHelperService(prisma, redis);
    this.sessionService =
      sessionService ?? new StreamSessionService(prisma, gateway, this.authHelper);
    this.vrPlayback =
      vrPlayback ?? new VrPlaybackService(prisma, redis, gateway, this.authHelper);
    this.hotspots = hotspots ?? new HotspotsService(prisma, gateway);
  }

  signLiveKitToken(params: LiveKitTokenParams): string {
    return signLiveKitJwt(params);
  }

  startSession(sessionId: string, principal: AuthenticatedPrincipal) {
    return this.sessionService.startSession(sessionId, principal);
  }

  endSession(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body?: { recordingAssetId?: string },
  ) {
    return this.sessionService.endSession(sessionId, principal, body);
  }

  joinSession(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body?: { handoffCode?: string },
  ) {
    return this.sessionService.joinSession(sessionId, principal, body);
  }

  createVrHandoff(sessionId: string, principal: AuthenticatedPrincipal) {
    return this.vrPlayback.createVrHandoff(sessionId, principal);
  }

  getParticipants(sessionId: string, principal: AuthenticatedPrincipal) {
    return this.vrPlayback.getParticipants(sessionId, principal);
  }

  getPlayback(sessionId: string, principal: AuthenticatedPrincipal) {
    return this.vrPlayback.getPlayback(sessionId, principal);
  }

  createHotspot(input: CreateHotspotInput) {
    return this.hotspots.createHotspot(input);
  }

  listHotspots() {
    return this.hotspots.listHotspots();
  }

  updateHotspot(id: string, body: UpdateHotspotInput) {
    return this.hotspots.updateHotspot(id, body);
  }

  deleteHotspot(id: string) {
    return this.hotspots.deleteHotspot(id);
  }

  triggerHotspotSpotlight(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body: TriggerHotspotSpotlightInput,
  ) {
    return this.hotspots.triggerHotspotSpotlight(sessionId, principal, body);
  }

  validateStreamKey(input: ValidateStreamKeyInput) {
    return this.authHelper.validateStreamKey(input);
  }
}
