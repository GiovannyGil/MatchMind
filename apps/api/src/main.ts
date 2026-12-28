import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import type { AppEnvironment } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  configureApp(app);
  const config = app.get<ConfigService<AppEnvironment, true>>(ConfigService);
  const port = config.get('API_PORT', { infer: true });
  await app.listen(port);
  Logger.log(`MatchMind API listening on http://localhost:${port}`, 'Bootstrap');
  Logger.log(`Swagger available at http://localhost:${port}/api/docs`, 'Bootstrap');
}

void bootstrap();
