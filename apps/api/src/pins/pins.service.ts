import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import type { CreatePinDto } from './dto/create-pin.dto.js';
import { belongsToSite, normalizePageUrl } from './page-url.js';

const MESSAGE_SELECT = {
  id: true,
  body: true,
  authorType: true,
  createdAt: true,
  author: { select: { name: true } },
} as const;

/** Eklentiye ve dashboard'a giden balon bilgisi. Gizli alan içermez. */
const PIN_SELECT = {
  id: true,
  number: true,
  pageUrl: true,
  selector: true,
  textSnippet: true,
  positionX: true,
  positionY: true,
  status: true,
  createdAt: true,
  createdBy: { select: { name: true } },
  messages: { orderBy: { createdAt: 'asc' }, select: MESSAGE_SELECT },
} as const;

@Injectable()
export class PinsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
  ) {}

  /** Bir sayfadaki açık balonlar. RESOLVED olanlar sitede görünmez (madde 6). */
  async listOpen(user: AuthUser, projectId: string, pageUrl?: string) {
    await this.projects.findAccessible(user, projectId);
    return this.prisma.pin.findMany({
      where: {
        projectId,
        status: { not: 'RESOLVED' },
        ...(pageUrl ? { pageUrl: normalizePageUrl(pageUrl) } : {}),
      },
      orderBy: { number: 'asc' },
      select: PIN_SELECT,
    });
  }

  async create(user: AuthUser, projectId: string, input: CreatePinDto) {
    const project = await this.projects.findAccessible(user, projectId);
    if (!belongsToSite(input.pageUrl, project.siteUrl)) {
      throw new ForbiddenException(`Bu projeye sadece ${new URL(project.siteUrl).origin} üzerinden yorum yapılabilir.`);
    }

    // Numara verme ve kaydetme tek işlem (transaction): ikisi birlikte olur ya da hiç olmaz.
    return this.prisma.$transaction(async (tx) => {
      const last = await tx.pin.aggregate({ where: { projectId }, _max: { number: true } });
      return tx.pin.create({
        data: {
          number: (last._max.number ?? 0) + 1,
          pageUrl: normalizePageUrl(input.pageUrl),
          selector: input.selector,
          textSnippet: input.textSnippet,
          positionX: input.positionX,
          positionY: input.positionY,
          projectId,
          createdById: user.id,
          messages: { create: { authorType: 'USER', authorId: user.id, body: input.body } },
        },
        select: PIN_SELECT,
      });
    });
  }

  async reply(user: AuthUser, pinId: string, body: string) {
    const pin = await this.prisma.pin.findUnique({ where: { id: pinId }, select: { projectId: true } });
    if (!pin) throw new NotFoundException('Balon bulunamadı.');
    await this.projects.findAccessible(user, pin.projectId);

    return this.prisma.message.create({
      data: { pinId, body, authorType: 'USER', authorId: user.id },
      select: MESSAGE_SELECT,
    });
  }
}
