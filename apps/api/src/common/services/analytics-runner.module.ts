import { Global, Module } from '@nestjs/common';
import { AnalyticsRunnerService } from './analytics-runner.service.js';

@Global()
@Module({
  providers: [AnalyticsRunnerService],
  exports: [AnalyticsRunnerService],
})
export class AnalyticsRunnerModule {}
