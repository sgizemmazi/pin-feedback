import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Madde 9'un kuralı burada:
   * ADMIN firmanın bütün projelerini görür.
   * DEVELOPER ve CLIENT sadece üye oldukları projeleri görür.
   */
  findVisibleTo(user: AuthUser) {
    const onlyMemberProjects = user.role === 'ADMIN' ? {} : { members: { some: { userId: user.id } } };
    return this.prisma.project.findMany({
      where: { organizationId: user.organizationId, ...onlyMemberProjects },
      select: { id: true, name: true, siteUrl: true, _count: { select: { pins: true } } },
      orderBy: { name: 'asc' },
    });
  }
}
