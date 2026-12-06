import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { Express } from 'express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  const trustProxy = configService.get<number>('TRUST_PROXY', 0);
  if (trustProxy > 0) {
    (app.getHttpAdapter().getInstance() as Express).set(
      'trust proxy',
      trustProxy,
    );
  }

  const corsOrigins = configService.get<string>(
    'CORS_ORIGINS',
    'http://localhost:5173',
  );
  app.enableCors({
    origin: corsOrigins.split(',').map((o) => o.trim()),
    credentials: true,
    // Agar client web (lintas origin) bisa membaca nama berkas dari GET /logs/export.
    exposedHeaders: ['Content-Disposition'],
  });

  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  const swaggerEnabled = configService.get<boolean>('SWAGGER_ENABLED', true);
  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('DayDone API')
      .setDescription(
        'Spesifikasi REST API untuk DayDone - Logbook Harian Mahasiswa Magang',
      )
      .setVersion('1.0.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Access token JWT: Bearer <accessToken>',
        },
        'bearer',
      )
      .addCookieAuth(
        'daydone_rt',
        {
          type: 'apiKey',
          in: 'cookie',
          description: 'Refresh token sesi web (HttpOnly)',
        },
        'cookie',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      jsonDocumentUrl: 'api/docs-json',
    });
  }

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
