import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import type {
  CompetitionItem,
  FixtureDetail,
  FixtureItem,
  OverviewResponse,
  PaginatedResponse,
  SeasonItem,
  TeamDetail,
  TeamItem,
} from '@matchmind/shared-types';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { EntitiesService } from './entities.service.js';

export class ListCompetitionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  type?: string;
}

export class ListSeasonsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  competitionId?: string;

  @IsOptional()
  @IsString()
  competitionIds?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  type?: string;
}

export class ListTeamsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  country?: string;
}

export class ListFixturesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  competitionId?: string;

  @IsOptional()
  @IsString()
  competitionIds?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  seasonId?: string;

  @IsOptional()
  @IsString()
  teamId?: string;

  @IsOptional()
  @IsIn(['SCHEDULED', 'FINISHED', 'scheduled', 'finished'])
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  upcoming?: boolean;
}

@ApiTags('entities')
@Controller('competitions')
export class CompetitionsController {
  constructor(private readonly entities: EntitiesService) {}

  @Get()
  @ApiOperation({ summary: 'Competiciones importadas' })
  list(
    @Query() query: ListCompetitionsQueryDto,
  ): Promise<PaginatedResponse<CompetitionItem>> {
    return this.entities.listCompetitions(query);
  }
}

@ApiTags('entities')
@Controller('seasons')
export class SeasonsController {
  constructor(private readonly entities: EntitiesService) {}

  @Get()
  @ApiOperation({ summary: 'Temporadas importadas' })
  list(@Query() query: ListSeasonsQueryDto): Promise<PaginatedResponse<SeasonItem>> {
    return this.entities.listSeasons(query);
  }
}

@ApiTags('entities')
@Controller('teams')
export class TeamsController {
  constructor(private readonly entities: EntitiesService) {}

  @Get()
  @ApiOperation({ summary: 'Equipos importados' })
  list(@Query() query: ListTeamsQueryDto): Promise<PaginatedResponse<TeamItem>> {
    return this.entities.listTeams(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de equipo con forma local y visitante' })
  get(@Param('id') id: string): Promise<TeamDetail> {
    return this.entities.getTeam(id);
  }
}

@ApiTags('entities')
@Controller('fixtures')
export class FixturesController {
  constructor(private readonly entities: EntitiesService) {}

  @Get()
  @ApiOperation({ summary: 'Partidos importados con filtros y paginación' })
  list(@Query() query: ListFixturesQueryDto): Promise<PaginatedResponse<FixtureItem>> {
    return this.entities.listFixtures(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de partido con forma previa, fuente y datos faltantes' })
  get(@Param('id') id: string): Promise<FixtureDetail> {
    return this.entities.getFixture(id);
  }
}

@ApiTags('system')
@Controller('system')
export class OverviewController {
  constructor(private readonly entities: EntitiesService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Resumen operativo para el dashboard' })
  overview(): Promise<OverviewResponse> {
    return this.entities.getOverview();
  }
}
