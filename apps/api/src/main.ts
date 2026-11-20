import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET eksik. apps/api/.env dosyasına ekle.');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // DTO kurallarını her istekte uygula; DTO'da olmayan alanları at.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
