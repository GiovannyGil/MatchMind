import { Module } from '@nestjs/common';
import {
  CompetitionsController,
  FixturesController,
  OverviewController,
  SeasonsController,
  TeamsController,
} from './entities.controller.js';
import { EntitiesService } from './entities.service.js';

@Module({
  controllers: [
    CompetitionsController,
    SeasonsController,
    TeamsController,
    FixturesController,
    OverviewController,
  ],
  providers: [EntitiesService],
  exports: [EntitiesService],
})
export class EntitiesModule {}
