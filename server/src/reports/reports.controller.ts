import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { OneTimeBlocks, ReportDetail, ReportsService } from './reports.service';

/**
 * 报告与分析 REST 接口：
 *  - POST /api/dpi/analyze     上传 PCAP 分析并落库（对应 Python 同名接口）
 *  - GET  /api/dpi/reports     历史报告列表
 *  - GET  /api/dpi/reports/:id 报告详情
 *  - DELETE /api/dpi/reports/:id 删除报告
 */
@Controller('api/dpi')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post('analyze')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 32 * 1024 * 1024 } }))
  async analyze(
    @UploadedFile() file: Express.Multer.File,
    @Query('blockApps') blockApps?: string | string[],
    @Query('blockIps') blockIps?: string | string[],
    @Query('blockDomains') blockDomains?: string | string[],
  ): Promise<ReportDetail> {
    if (!file) {
      throw new BadRequestException('PCAP file is required (multipart field "file")');
    }
    const oneTime: OneTimeBlocks = {
      apps: this.toArray(blockApps),
      ips: this.toArray(blockIps),
      domains: this.toArray(blockDomains),
    };
    try {
      return await this.reports.analyzeAndSave(file.buffer, file.originalname, oneTime);
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      const msg = err instanceof Error ? err.message : 'Analysis failed';
      throw new BadRequestException(msg);
    }
  }

  @Get('reports')
  async findAll(
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ) {
    return this.reports.findAll(limit, offset);
  }

  @Get('reports/:id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<ReportDetail> {
    const detail = await this.reports.findOne(id);
    if (!detail) {
      throw new BadRequestException(`Report not found: ${id}`);
    }
    return detail;
  }

  @Delete('reports/:id')
  @HttpCode(200)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.reports.remove(id);
    return { message: `Report removed: ${id}` };
  }

  /** 将单值或重复 query 参数统一成数组。 */
  private toArray(value?: string | string[]): string[] {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }
}
