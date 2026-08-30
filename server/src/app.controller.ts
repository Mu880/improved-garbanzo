import { Controller, Get } from '@nestjs/common';

/** 健康检查接口，对应 Python GET /api/dpi/health。 */
@Controller('api')
export class AppController {
  @Get('health')
  health() {
    return { status: 'UP', service: 'DPI Engine - NestJS' };
  }
}
