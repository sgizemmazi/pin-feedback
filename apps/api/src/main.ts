import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET eksik. apps/api/.env dosyasına ekle.');
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Ekran görüntüleri yüzünden istekler varsayılan 100 KB sınırını aşabilir.
  app.useBodyParser('json', { limit: '5mb' });
  // DTO kurallarını her istekte uygula; DTO'da olmayan alanları at.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
