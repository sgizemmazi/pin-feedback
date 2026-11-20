import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** @Global: her modül PrismaService'i ayrıca import etmeden kullanabilir. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
