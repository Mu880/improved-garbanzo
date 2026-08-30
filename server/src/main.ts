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

  // CORS：允许前端跨域，来源由环境变量配置
  const origin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.enableCors({
    origin: origin.split(',').map((o) => o.trim()),
    credentials: true,
  });

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`DPI Analyzer backend listening on :${port}`);
}

void bootstrap();
