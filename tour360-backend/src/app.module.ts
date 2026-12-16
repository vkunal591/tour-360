import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { RedisModule } from './core/cache/redis.module';
import { GlobalExceptionFilter } from './core/common/filters/global-exception.filter';
import { JwtAuthGuard } from './core/common/guards/jwt-auth.guard';
import { OwnershipTypeGuard } from './core/common/guards/ownership-type.guard';
import { PermissionsGuard } from './core/common/guards/permissions.guard';
import { AuditLogInterceptor } from './core/common/interceptors/audit-log.interceptor';
import { ResponseEnvelopeInterceptor } from './core/common/interceptors/response.interceptor';
import { PrismaModule } from './core/database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { BranchesModule } from './modules/branches/branches.module';
import { DestinationsModule } from './modules/destinations/destinations.module';
import { GeoModule } from './modules/geo/geo.module';
import { GuidesModule } from './modules/guides/guides.module';
import { HealthModule } from './modules/health/health.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { MeModule } from './modules/me/me.module';
import { MediaModule } from './modules/media/media.module';
import { OperationsModule } from './modules/operations/operations.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { StreamingModule } from './modules/streaming/streaming.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { ToursModule } from './modules/tours/tours.module';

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
    HealthModule,
  ],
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
