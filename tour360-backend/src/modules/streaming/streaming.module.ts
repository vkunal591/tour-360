import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StreamingController } from './streaming.controller';
import { StreamingGateway } from './streaming.gateway';
import { StreamingService } from './streaming.service';

@Module({
  imports: [AuthModule],
  controllers: [StreamingController],
  providers: [StreamingService, StreamingGateway],
  exports: [StreamingService, StreamingGateway],
})
export class StreamingModule {}
