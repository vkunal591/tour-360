import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HotspotsService } from './helpers/hotspots.service';
import { StreamAuthHelperService } from './helpers/stream-auth-helper.service';
import { StreamSessionService } from './helpers/stream-session.service';
import { StreamingController } from './streaming.controller';
import { StreamingPresenceService } from './helpers/streaming-presence.service';
import { StreamingGateway } from './helpers/streaming.gateway';
import { StreamingService } from './streaming.service';
import { VrPlaybackService } from './helpers/vr-playback.service';

@Module({
  imports: [AuthModule],
  controllers: [StreamingController],
  providers: [
    StreamingPresenceService,
    StreamingGateway,
    StreamAuthHelperService,
    StreamSessionService,
    VrPlaybackService,
    HotspotsService,
    StreamingService,
  ],
  exports: [StreamingService, StreamingGateway],
})
export class StreamingModule {}
