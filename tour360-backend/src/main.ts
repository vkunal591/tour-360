import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import {
  authRateLimitMiddleware,
  securityHeadersMiddleware,
} from './common/middleware/security-and-rate-limit';

async function bootstrap() {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_ACCESS_SECRET ||
      process.env.JWT_ACCESS_SECRET === 'dev_access_secret')
  ) {
    throw new Error('JWT_ACCESS_SECRET must be set to a strong secret in production');
  }

  if (process.env.NODE_ENV === 'production') {
    const requiredR2 = [
      'R2_ACCOUNT_ID',
      'R2_ENDPOINT',
      'R2_BUCKET',
      'R2_ACCESS_KEY_ID',
      'R2_SECRET_ACCESS_KEY',
      'R2_PUBLIC_CDN_URL',
    ];
    const missingR2 = requiredR2.filter((key) => !process.env[key]);
    if (missingR2.length > 0) {
      throw new Error(`R2 production configuration is incomplete: missing ${missingR2.join(', ')}`);
    }
    const r2Endpoint = process.env.R2_ENDPOINT ?? '';
    const r2PublicCdnUrl = process.env.R2_PUBLIC_CDN_URL ?? '';
    if (!r2Endpoint.startsWith('https://') || !r2PublicCdnUrl.startsWith('https://')) {
      throw new Error('R2_ENDPOINT and R2_PUBLIC_CDN_URL must use HTTPS in production');
    }
  }

  const app = await NestFactory.create(AppModule, { rawBody: true });

  const expressApp = app.getHttpAdapter().getInstance();
  if (typeof expressApp?.disable === 'function') {
    expressApp.disable('x-powered-by');
  }

  app.use(securityHeadersMiddleware);
  app.use(authRateLimitMiddleware);

  app.setGlobalPrefix('api/v1', {
    exclude: ['health/live', 'health/ready'],
  });
  app.use(cookieParser());

  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins,
    credentials: true,
  });

  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Tour360 API')
      .setDescription('Centralised Global Virtual Tourism Platform API (PostgreSQL + Prisma)')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}

bootstrap();
