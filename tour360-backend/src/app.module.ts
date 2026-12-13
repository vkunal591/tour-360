import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { OwnershipTypeGuard } from './common/guards/ownership-type.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response.interceptor';
import { AuthModule } from './modules/auth/auth.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { BranchesModule } from './modules/branches/branches.module';
import { DestinationsModule } from './modules/destinations/destinations.module';
import { GeoModule } from './modules/geo/geo.module';
import { GuidesModule } from './modules/guides/guides.module';
import { HealthController } from './modules/health/health.controller';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { MeModule } from './modules/me/me.module';
import { MediaModule } from './modules/media/media.module';
import { OperationsModule } from './modules/operations/operations.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { StreamingModule } from './modules/streaming/streaming.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { ToursModule } from './modules/tours/tours.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    RbacModule,
    AuthModule,
    MeModule,
    GeoModule,
    BranchesModule,
    DestinationsModule,
    SubmissionsModule,
    MediaModule,
    ToursModule,
    GuidesModule,
    BookingsModule,
    PaymentsModule,
    StreamingModule,
    MarketplaceModule,
    OperationsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: OwnershipTypeGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
    { provide: APP_INTERCEPTOR, useClass: AuditLogInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
