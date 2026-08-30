import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 全局参数校验：自动剥离未声明字段，并做类型转换
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // CORS：来源由环境变量 CORS_ORIGIN 配置，支持逗号分隔多域名；
  // 设为 * 表示放行任意来源（演示用），未设置则仅允许本地开发前端。
  const originRaw = process.env.CORS_ORIGIN;
  let origin: boolean | string[] = ['http://localhost:5173'];
  if (originRaw === '*') {
    origin = true;
  } else if (originRaw) {
    origin = originRaw.split(',').map((o) => o.trim());
  }
  app.enableCors({
    origin,
    credentials: true,
  });

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`DPI Analyzer backend listening on :${port}`);
}

void bootstrap();
