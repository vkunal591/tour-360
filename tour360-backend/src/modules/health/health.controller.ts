import { Controller, Get, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BaseController } from '../../core/base/base.controller';
import { RedisService } from '../../core/cache/redis.service';
import { Public } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController extends BaseController {
  constructor(
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly redis?: RedisService,
  ) {
    super();
  }

  @Public()
  @Get('live')
  live() {
    return {
      status: 'ok',
      service: 'tour360-backend',
      timestampUtc: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  async ready() {
    let dbStatus = 'skipped';
    if (this.prisma && process.env.SKIP_DB_CONNECT !== 'true') {
      try {
        await this.prisma.$queryRaw`SELECT 1`;
        dbStatus = 'connected';
      } catch {
        throw new ServiceUnavailableException({
          status: 'degraded',
          db: 'unreachable',
        });
      }
    }

    let cacheStatus = 'skipped';
    if (this.redis && process.env.SKIP_REDIS_CONNECT !== 'true') {
      await this.redis.get('health:ready');
      cacheStatus = 'connected';
    }

    return {
      status: 'ready',
      db: dbStatus,
      cache: cacheStatus,
      timestampUtc: new Date().toISOString(),
    };
  }
}
