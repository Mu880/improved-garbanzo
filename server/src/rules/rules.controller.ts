import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

import { ALL_APP_TYPES, AppType } from '../common/app-type';
import { CreateRuleDto } from './dto/create-rule.dto';
import { RulesService } from './rules.service';
import { RuleEntity, RuleType } from './rule.entity';

/**
 * 规则管理 REST 接口，对应 Python main.py 的 /api/dpi/rules*。
 * 增强点：规则持久化到 MySQL，且支持按 id 删除单条规则。
 */
@Controller('api/dpi/rules')
export class RulesController {
  constructor(private readonly rules: RulesService) {}

  @Get()
  async findAll(): Promise<RuleEntity[]> {
    return this.rules.findAll();
  }

  @Post('ip')
  @HttpCode(201)
  async addIp(@Body() dto: CreateRuleDto) {
    return this.safeCreate(RuleType.IP, dto.value);
  }

  @Post('app')
  @HttpCode(201)
  async addApp(@Body() dto: CreateRuleDto) {
    return this.safeCreate(RuleType.APP, dto.value);
  }

  @Post('domain')
  @HttpCode(201)
  async addDomain(@Body() dto: CreateRuleDto) {
    return this.safeCreate(RuleType.DOMAIN, dto.value);
  }

  @Delete(':id')
  @HttpCode(200)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.rules.remove(id);
    return { message: `Rule removed: ${id}` };
  }

  @Delete()
  @HttpCode(200)
  async clearAll() {
    await this.rules.clearAll();
    return { message: 'All rules cleared' };
  }

  private async safeCreate(ruleType: RuleType, value: string) {
    try {
      const rule = await this.rules.create(ruleType, value);
      return { message: `Rule added: ${ruleType}=${rule.value}`, rule };
    } catch (err) {
      throw this.toHttpError(err, ruleType);
    }
  }

  /** 应用类型非法时返回 400 并附带合法枚举列表，便于前端提示。 */
  private toHttpError(err: unknown, ruleType: RuleType): BadRequestException | ConflictException {
    if (err instanceof ConflictException) return err;
    if (err instanceof Error && /Unknown app type/i.test(err.message)) {
      return new BadRequestException({
        error: 'Unknown app type',
        validApps: ALL_APP_TYPES as AppType[],
      });
    }
    if (err instanceof Error) {
      return new BadRequestException(`${ruleType} rule: ${err.message}`);
    }
    return new BadRequestException(`Invalid ${ruleType} rule`);
  }
}
