import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { CreateProjectDto, UpdateProjectDto } from './dto/project.dto.js';

/** Yönetim ekranında bir proje: ayarları ve üyeleriyle. */
const ADMIN_PROJECT_SELECT = {
  id: true,
  name: true,
  siteUrl: true,
  githubRepo: true,
  jiraProjectKey: true,
  createdAt: true,
  _count: { select: { pins: true } },
  members: { select: { user: { select: { id: true, name: true, email: true, role: true } } } },
} as const;

type AdminProjectRow = { members: { user: { id: string; name: string; email: string; role: string } }[] };

/** { members: [{ user }] } → { members: [user] } */
const flattenMembers = <T extends AdminProjectRow>({ members, ...project }: T) => ({
  ...project,
  members: members.map((member) => member.user),
});

/** Formdan gelen isteğe bağlı alan: gönderilmediyse dokunma, boşsa sil. */
const optional = (value: string | null | undefined) => (value === undefined ? undefined : value?.trim() || null);

/** Site adresinin sadece kök kısmı saklanır: https://site.com/sayfa → https://site.com */
const toOrigin = (url: string) => new URL(url).origin;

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

  /** Bu projede task atanabilecek kişiler: firmanın yöneticileri ve projenin developer'ları. */
  async findAssignees(user: AuthUser, projectId: string) {
    await this.findAccessible(user, projectId);
    return this.prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [{ role: 'ADMIN' }, { role: 'DEVELOPER', memberships: { some: { projectId } } }],
      },
      select: { id: true, name: true, role: true },
      orderBy: { name: 'asc' },
    });
  }

  // ---------- Yönetim (sadece ADMIN) ----------

  async listForAdmin(user: AuthUser) {
    const projects = await this.prisma.project.findMany({
      where: { organizationId: user.organizationId },
      select: ADMIN_PROJECT_SELECT,
      orderBy: { name: 'asc' },
    });
    return projects.map(flattenMembers);
  }

  async create(user: AuthUser, input: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        name: input.name.trim(),
        siteUrl: toOrigin(input.siteUrl),
        githubRepo: optional(input.githubRepo) ?? null,
        jiraProjectKey: optional(input.jiraProjectKey) ?? null,
        organizationId: user.organizationId,
      },
      select: { id: true },
    });
    return this.findForAdmin(user, project.id);
  }

  async update(user: AuthUser, projectId: string, input: UpdateProjectDto) {
    await this.findAccessible(user, projectId);
    await this.prisma.project.update({
      where: { id: projectId },
      data: {
        name: input.name?.trim(),
        siteUrl: input.siteUrl ? toOrigin(input.siteUrl) : undefined,
        githubRepo: optional(input.githubRepo),
        jiraProjectKey: optional(input.jiraProjectKey),
      },
    });
    return this.findForAdmin(user, projectId);
  }

  /**
   * Projenin üye listesini verilen listeyle değiştirir.
   * Yöneticiler zaten her projeyi gördüğü için üye yapılmaz.
   */
  async setMembers(user: AuthUser, projectId: string, userIds: string[]) {
    await this.findAccessible(user, projectId);
    const ids = [...new Set(userIds)];
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids }, organizationId: user.organizationId, role: { in: ['DEVELOPER', 'CLIENT'] } },
      select: { id: true },
    });
    if (users.length !== ids.length) throw new BadRequestException('Listede eklenemeyecek bir kullanıcı var.');

    await this.prisma.$transaction([
      this.prisma.projectMember.deleteMany({ where: { projectId, userId: { notIn: ids } } }),
      this.prisma.projectMember.createMany({ data: ids.map((userId) => ({ userId, projectId })), skipDuplicates: true }),
    ]);
    return this.findForAdmin(user, projectId);
  }

  private async findForAdmin(user: AuthUser, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: user.organizationId },
      select: ADMIN_PROJECT_SELECT,
    });
    if (!project) throw new NotFoundException('Proje bulunamadı.');
    return flattenMembers(project);
  }
}
