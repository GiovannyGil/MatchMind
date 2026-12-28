import { Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ProviderCheckResponse, ProviderListResponse } from '@matchmind/shared-types';
import { ProvidersService } from './providers.service.js';

@ApiTags('providers')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Get()
  @ApiOperation({ summary: 'Proveedores de datos disponibles, cobertura y último chequeo' })
  @ApiOkResponse({ description: 'Lista de proveedores con estado de configuración.' })
  list(): Promise<ProviderListResponse> {
    return this.providersService.list();
  }

  @Post(':key/check')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Comprobar conectividad y configuración de un proveedor' })
  @ApiOkResponse({ description: 'Resultado del chequeo del proveedor.' })
  check(@Param('key') key: string): Promise<ProviderCheckResponse> {
    return this.providersService.check(key);
  }
}
