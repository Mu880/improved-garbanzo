import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AnalyzerService } from '../analyzer/analyzer.service';
import { buildRuleSnapshot } from '../analyzer/rules-snapshot';
import { AppType, parseAppType } from '../common/app-type';
import { DpiReport } from '../common/models';
import { RulesService } from '../rules/rules.service';
import { BlockedFlowEntity } from './blocked-flow.entity';
import { ReportEntity } from './report.entity';

/** 一次性拦截规则，来自 analyze 请求的 query 参数。 */
export interface OneTimeBlocks {
  apps: string[];
  ips: string[];
  domains: string[];
}

/** 报告详情（含被拦截流），返回给前端。 */
export interface ReportDetail {
  id: number;
  filename: string;
  createdAt: string;
  report: DpiReport;
}

/**
 * 报告服务：调用分析引擎、合并规则快照、持久化报告、提供历史查询。
 */
@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(ReportEntity)
    private readonly reportRepo: Repository<ReportEntity>,
    @InjectRepository(BlockedFlowEntity)
    private readonly blockedRepo: Repository<BlockedFlowEntity>,
    private readonly analyzer: AnalyzerService,
    private readonly rules: RulesService,
  ) {}

  /**
   * 分析 PCAP 并落库。规则来源 = 数据库持久化规则 ∪ 请求一次性规则。
   * 对应 Python main.py 的 POST /api/dpi/analyze，但保留持久化规则而非每次清空。
   */
  async analyzeAndSave(
    data: Buffer,
    filename: string,
    oneTime: OneTimeBlocks,
  ): Promise<ReportDetail> {
    if (!data || data.length === 0) {
      throw new BadRequestException('PCAP file is empty');
    }

    const snapshot = await this.rules.buildSnapshot();
    // 一次性规则合并：校验 app 合法性
    const extraApps = oneTime.apps.map((a) => parseAppType(a));
    const mergedIps = Array.from(new Set([...snapshot.blockedIps, ...oneTime.ips.map((v) => v.trim())].filter(Boolean)));
    const mergedApps = Array.from(new Set([...snapshot.blockedApps, ...extraApps]));
    const mergedDomains = Array.from(
      new Set([...snapshot.blockedDomains, ...oneTime.domains.map((v) => v.toLowerCase().trim())].filter(Boolean)),
    );
    const mergedSnapshot = buildRuleSnapshot(mergedIps, mergedApps, mergedDomains);

    const result = this.analyzer.analyzePcap(data, mergedSnapshot);

    const entity = this.reportRepo.create({
      filename: filename || 'unknown.pcap',
      totalPackets: result.totalPackets,
      tcpPackets: result.tcpPackets,
      udpPackets: result.udpPackets,
      totalBytes: result.totalBytes,
      forwarded: result.forwarded,
      dropped: result.dropped,
      appBreakdown: result.appBreakdown,
      detectedSnis: result.detectedSnis,
      warnings: result.warnings,
      blockedFlows: result.blockedFlows.map((f) =>
        this.blockedRepo.create({ flow: f.flow, reason: f.reason, packets: f.packets }),
      ),
    });
    const saved = await this.reportRepo.save(entity);

    return {
      id: saved.id,
      filename: saved.filename,
      createdAt: saved.createdAt.toISOString(),
      report: result,
    };
  }

  /** 历史报告列表（不展开明细，避免响应过大）。 */
  async findAll(limit = 20, offset = 0): Promise<{ total: number; items: any[] }> {
    const [items, total] = await this.reportRepo.findAndCount({
      select: ['id', 'filename', 'totalPackets', 'dropped', 'forwarded', 'totalBytes', 'createdAt'],
      order: { createdAt: 'DESC' },
      take: Math.min(limit, 100),
      skip: offset,
    });
    return { total, items };
  }

  /** 报告详情，含被拦截流明细。 */
  async findOne(id: number): Promise<ReportDetail> {
    const entity = await this.reportRepo.findOne({ where: { id } });
    if (!entity) return null;
    const report: DpiReport = {
      totalPackets: entity.totalPackets,
      tcpPackets: entity.tcpPackets,
      udpPackets: entity.udpPackets,
      totalBytes: entity.totalBytes,
      forwarded: entity.forwarded,
      dropped: entity.dropped,
      appBreakdown: entity.appBreakdown,
      detectedSnis: entity.detectedSnis,
      blockedFlows: (entity.blockedFlows || []).map((f) => ({
        flow: f.flow,
        reason: f.reason,
        packets: f.packets,
      })),
      warnings: entity.warnings,
    };
    return {
      id: entity.id,
      filename: entity.filename,
      createdAt: entity.createdAt.toISOString(),
      report,
    };
  }

  async remove(id: number): Promise<void> {
    await this.reportRepo.delete(id);
  }
}
