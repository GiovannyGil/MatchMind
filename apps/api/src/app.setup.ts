import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_PREFIX, API_VERSION } from '@matchmind/shared-types';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';

interface SetupOptions {
  swagger?: boolean;
}

export function configureApp(app: INestApplication, options: SetupOptions = {}): void {
  const { swagger = true } = options;

  // Las importaciones normalizadas de OpenFootball pueden pesar varios MB.
  const expressApp = app as NestExpressApplication;
  if (typeof expressApp.useBodyParser === 'function') {
    expressApp.useBodyParser('json', { limit: '50mb' });
    expressApp.useBodyParser('urlencoded', { extended: true, limit: '1mb' });
  }

  app.setGlobalPrefix(API_PREFIX.slice(1));
  app.enableCors({
    origin: (process.env.WEB_URL ?? process.env.CORS_ORIGIN ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  if (swagger) {
    const config = new DocumentBuilder()
      .setTitle('MatchMind API')
      .setDescription('Football Intelligence & Prediction Platform API')
      .setVersion(API_VERSION)
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }
}
