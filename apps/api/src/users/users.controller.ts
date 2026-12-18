import { Body, ConflictException, Controller, Get, Post } from '@nestjs/common';
import { hashPassword } from '../auth/password.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';

/** Dışarıya çıkan kullanıcı bilgisi. passwordHash asla burada olmaz. */
const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  memberships: { select: { project: { select: { id: true, name: true } } } },
} as const;

@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /users → firmadaki herkes ve üye oldukları projeler. Sadece ADMIN. */
  @Roles('ADMIN')
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const users = await this.prisma.user.findMany({
      where: { organizationId: user.organizationId },
      select: USER_SELECT,
      orderBy: { name: 'asc' },
    });
    return users.map(({ memberships, ...rest }) => ({ ...rest, projects: memberships.map((item) => item.project) }));
  }

  /** POST /users → firmaya yeni kişi ekler. Sadece ADMIN. */
  @Roles('ADMIN')
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() input: CreateUserDto) {
    const email = input.email.trim().toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) throw new ConflictException('Bu e-posta ile kayıtlı biri zaten var.');

    const created = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        role: input.role,
        passwordHash: await hashPassword(input.password),
        organizationId: user.organizationId,
      },
      select: USER_SELECT,
    });
    const { memberships, ...rest } = created;
    return { ...rest, projects: memberships.map((item) => item.project) };
  }
}
