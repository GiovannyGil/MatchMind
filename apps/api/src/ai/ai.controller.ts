import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type {
  AiChatResponse,
  AiExplanationResponse,
  AiStatusResponse,
  OllamaModelInfo,
} from '@matchmind/shared-types';
import { AiChatRequestDto, AiChatResponseDto } from './dto/ai.dto.js';
import { AiService } from './ai.service.js';

@ApiTags('system')
@Controller('system/ai')
export class AiSystemController {
  constructor(private readonly aiService: AiService) {}

  @Get('status')
  @ApiOperation({
    summary: 'Estado de Ollama y del modelo local configurado (no bloquea la plataforma si está offline)',
  })
  @ApiOkResponse({ description: 'Estado de Ollama (ready, model_missing u offline).' })
  getStatus(): Promise<AiStatusResponse> {
    return this.aiService.getStatus();
  }
}

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('models')
  @ApiOperation({ summary: 'Modelos locales detectados en Ollama' })
  @ApiOkResponse({ description: 'Lista de modelos.' })
  @ApiServiceUnavailableResponse({ description: 'Ollama no disponible.' })
  listModels(): Promise<OllamaModelInfo[]> {
    return this.aiService.listModels();
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Chat con el modelo local acotado al dominio de MatchMind' })
  @ApiOkResponse({ type: AiChatResponseDto })
  @ApiServiceUnavailableResponse({ description: 'Ollama no disponible o error de generación.' })
  chat(@Body() body: AiChatRequestDto): Promise<AiChatResponse> {
    return this.aiService.chat(body);
  }

  @Post('analyses/:analysisId/explanation')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Explica con Ollama un análisis guardado; valida cifras contra el resultado estadístico sin modificarlo',
  })
  @ApiServiceUnavailableResponse({ description: 'Ollama no disponible o modelo no instalado.' })
  explain(@Param('analysisId') analysisId: string): Promise<AiExplanationResponse> {
    return this.aiService.explainAnalysis(analysisId);
  }
}
