import { Module } from '@nestjs/common';
import { AiController, AiSystemController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { OllamaService } from './ollama.service.js';

@Module({
  controllers: [AiSystemController, AiController],
  providers: [OllamaService, AiService],
  exports: [AiService, OllamaService],
})
export class AiModule {}
