import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AppType, parseAppType } from '../common/app-type';
import { buildRuleSnapshot, RuleSnapshot } from '../analyzer/rules-snapshot';
import { CreateRuleDto } from './dto/create-rule.dto';
import { RuleEntity, RuleType } from './rule.entity';

/**
 * 规则服务：负责规则的 CRUD 与拦截判定快照构建。
 * 对应 Python rules.RuleManager 的全部能力，但持久化到 MySQL。
 */
@Injectable()
export class RulesService {
  constructor(
    @InjectRepository(RuleEntity)
    private readonly repo: Repository<RuleEntity>,
  ) {}

  /** 查询全部规则（带 id），前端据此展示与删除。 */
  async findAll(): Promise<RuleEntity[]> {
    return this.repo.find({ order: { ruleType: 'ASC', value: 'ASC' } });
  }

  /**
   * 构建分析用的只读快照，避免分析期间规则变化导致结果不一致。
   * 对应 Python analyze_pcap 传入的 RuleManager。
   */
  async buildSnapshot(): Promise<RuleSnapshot> {
    const items = await this.findAll();
    const ips: string[] = [];
    const apps: AppType[] = [];
    const domains: string[] = [];
    for (const r of items) {
      switch (r.ruleType) {
        case RuleType.IP:
          ips.push(r.value);
          break;
        case RuleType.APP:
          apps.push(r.value as AppType);
          break;
        case RuleType.DOMAIN:
          domains.push(r.value);
          break;
      }
    }
    return buildRuleSnapshot(ips, apps, domains);
  }

  /** 添加单条规则，重复值由数据库唯一约束拦截。 */
  async create(ruleType: RuleType, rawValue: string): Promise<RuleEntity> {
    const value = this.normalize(ruleType, rawValue);
    const entity = this.repo.create({ ruleType, value });
    try {
      return await this.repo.save(entity);
    } catch (err) {
      if (this.isDuplicateError(err)) {
        throw new ConflictException(`Rule already exists: ${ruleType}=${value}`);
      }
      throw err;
    }
  }

  /** 按 id 删除单条规则。 */
  async remove(id: number): Promise<void> {
    await this.repo.delete(id);
  }

  /** 清空全部规则。 */
  async clearAll(): Promise<void> {
    await this.repo.clear();
  }

  /** 应用类型合法性校验：非法 AppType 抛错，便于 controller 转 400。 */
  private normalize(ruleType: RuleType, value: string): string {
    const v = (value || '').trim();
    if (!v) {
      throw new Error(`${ruleType} rule value is required`);
    }
    if (ruleType === RuleType.APP) {
      // 校验并归一化为枚举大写值；非法值会抛出
      return parseAppType(v);
    }
    if (ruleType === RuleType.IP) {
      return v;
    }
    // 域名规则小写存储，与 is_blocked 的 includes 比较保持一致
    return v.toLowerCase();
  }

  private isDuplicateError(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err);
    return /ER_DUP_ENTRY|Duplicate entry|UNIQUE/i.test(msg);
  }
}
