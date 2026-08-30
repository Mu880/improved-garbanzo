import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AnalyzerModule } from './analyzer/analyzer.module';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { ReportsModule } from './reports/reports.module';
import { RulesModule } from './rules/rules.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AnalyzerModule,
    RulesModule,
    ReportsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
