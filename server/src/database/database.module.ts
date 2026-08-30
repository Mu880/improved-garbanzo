import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlockedFlowEntity } from '../reports/blocked-flow.entity';
import { ReportEntity } from '../reports/report.entity';
import { RuleEntity } from '../rules/rule.entity';

/**
 * TypeORM 数据库配置。通过 DB_TYPE 在 MySQL(本地/docker) 与 PostgreSQL(Render 免费档) 间切换。
 * 所有连接参数来自环境变量，方便本地、docker-compose、Render 多环境切换。
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: (config.get<string>('DB_TYPE') || 'mysql') as 'mysql' | 'postgres',
        host: config.get<string>('DB_HOST', '127.0.0.1'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USER', 'dpier'),
        password: config.get<string>('DB_PASSWORD', 'dpier_secret'),
        database: config.get<string>('DB_NAME', 'packet_analyzer'),
        entities: [RuleEntity, ReportEntity, BlockedFlowEntity],
        synchronize: config.get<string>('DB_SYNC', 'true') === 'true',
        logging: config.get<string>('DB_LOGGING', 'false') === 'true',
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
