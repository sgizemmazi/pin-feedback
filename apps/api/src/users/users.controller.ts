import { Controller, Get } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /users → firmadaki herkes. Sadece ADMIN. */
  @Roles('ADMIN')
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.user.findMany({
      where: { organizationId: user.organizationId },
      select: { id: true, name: true, email: true, role: true }, // passwordHash asla dışarı çıkmaz
      orderBy: { name: 'asc' },
    });
  }
}
