import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { JwtPayload } from './auth.types.js';
import { verifyPassword } from './password.js';

const INVALID_CREDENTIALS = 'E-posta veya şifre hatalı.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    const isValid = user ? await verifyPassword(password, user.passwordHash) : false;

    // "Böyle bir kullanıcı yok" demiyoruz; yoksa kötü niyetli biri hangi e-postaların kayıtlı olduğunu öğrenir.
    if (!user || !isValid) throw new UnauthorizedException(INVALID_CREDENTIALS);

    const payload: JwtPayload = { sub: user.id, org: user.organizationId, role: user.role };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  findMe(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, organization: { select: { id: true, name: true } } },
    });
  }
}
