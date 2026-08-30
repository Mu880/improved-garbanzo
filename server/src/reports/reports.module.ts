import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AnalyzerModule } from '../analyzer/analyzer.module';
import { RulesModule } from '../rules/rules.module';
import { BlockedFlowEntity } from './blocked-flow.entity';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportEntity } from './report.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ReportEntity, BlockedFlowEntity]),
    AnalyzerModule,
    RulesModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
