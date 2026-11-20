import { Injectable, NotFoundException } from '@nestjs/common';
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
  private visibleWhere(user: AuthUser) {
    const onlyMemberProjects = user.role === 'ADMIN' ? {} : { members: { some: { userId: user.id } } };
    return { organizationId: user.organizationId, ...onlyMemberProjects };
  }

  findVisibleTo(user: AuthUser) {
    return this.prisma.project.findMany({
      where: this.visibleWhere(user),
      select: { id: true, name: true, siteUrl: true, _count: { select: { pins: true } } },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Kişi bu projeye erişebiliyorsa projeyi döner.
   * Erişemiyorsa "yok" der: "yetkin yok" demek projenin var olduğunu ele verirdi.
   */
  async findAccessible(user: AuthUser, projectId: string) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId, ...this.visibleWhere(user) } });
    if (!project) throw new NotFoundException('Proje bulunamadı.');
    return project;
  }
}
