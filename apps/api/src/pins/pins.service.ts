import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FeedbackAiService } from '../ai/feedback-ai.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JiraService } from '../jira/jira.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import type { CreatePinDto } from './dto/create-pin.dto.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateStatusDto } from './dto/update-status.dto.js';
import { belongsToSite, normalizePageUrl } from './page-url.js';
import { MESSAGE_SELECT, PIN_SELECT } from './pin-select.js';

@Injectable()
export class PinsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly ai: FeedbackAiService,
    private readonly jira: JiraService,
  ) {}

  /** Ekran görüntüsü listede gönderilmez (büyük); dashboard ihtiyaç duyunca bunu ister. */
  async findScreenshot(user: AuthUser, pinId: string) {
    await this.findAccessiblePin(user, pinId);
    const pin = await this.prisma.pin.findUniqueOrThrow({
      where: { id: pinId },
      select: { screenshot: true, screenshotMeta: true },
    });
    return { dataUrl: pin.screenshot, meta: pin.screenshotMeta };
  }

  /** Tek balon. Eklenti AI'ın işi bitti mi diye bunu tekrar tekrar sorar. */
  async findOne(user: AuthUser, pinId: string) {
    await this.findAccessiblePin(user, pinId);
    return this.prisma.pin.findUniqueOrThrow({ where: { id: pinId }, select: PIN_SELECT });
  }

  /**
   * Projedeki balonlar.
   * Eklenti çözülmüşleri istemez: RESOLVED olanlar sitede görünmez (madde 6).
   * Dashboard ise geçmişi görmek için onları da ister.
   */
  async list(user: AuthUser, projectId: string, options: { pageUrl?: string; includeResolved?: boolean }) {
    await this.projects.findAccessible(user, projectId);
    return this.prisma.pin.findMany({
      where: {
        projectId,
        ...(options.includeResolved ? {} : { status: { not: 'RESOLVED' as const } }),
        ...(options.pageUrl ? { pageUrl: normalizePageUrl(options.pageUrl) } : {}),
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
    const pin = await this.prisma.$transaction(async (tx) => {
      const last = await tx.pin.aggregate({ where: { projectId }, _max: { number: true } });
      return tx.pin.create({
        data: {
          number: (last._max.number ?? 0) + 1,
          pageUrl: normalizePageUrl(input.pageUrl),
          selector: input.selector,
          textSnippet: input.textSnippet,
          positionX: input.positionX,
          positionY: input.positionY,
          elementContext: input.elementContext as Prisma.InputJsonValue | undefined,
          screenshot: input.screenshot?.dataUrl,
          screenshotMeta: input.screenshot?.meta as Prisma.InputJsonValue | undefined,
          status: 'AI_WORKING', // AI hemen işe başlıyor
          projectId,
          createdById: user.id,
          messages: { create: { authorType: 'USER', authorId: user.id, body: input.body } },
        },
        select: PIN_SELECT,
      });
    });

    this.ai.processInBackground(pin.id);
    return pin;
  }

  /** Balonu bulur ve kişinin o balonun projesine erişimi var mı kontrol eder. */
  private async findAccessiblePin(user: AuthUser, pinId: string) {
    const pin = await this.prisma.pin.findUnique({ where: { id: pinId }, select: { id: true, projectId: true } });
    if (!pin) throw new NotFoundException('Balon bulunamadı.');
    await this.projects.findAccessible(user, pin.projectId);
    return pin;
  }

  async reply(user: AuthUser, pinId: string, body: string) {
    await this.findAccessiblePin(user, pinId);

    const message = await this.prisma.message.create({
      data: { pinId, body, authorType: 'USER', authorId: user.id },
      select: MESSAGE_SELECT,
    });

    // Müşteri AI'ın sorusuna cevap verdiyse ya da önizlemeye yorum yazdıysa AI tekrar düşünür.
    // Developer'ın cevapları AI'ı tetiklemez: o noktada konu insana geçmiştir.
    const { status } = await this.prisma.pin.findUniqueOrThrow({ where: { id: pinId }, select: { status: true } });
    if (user.role === 'CLIENT' && (status === 'OPEN' || status === 'PREVIEW_READY')) {
      await this.prisma.pin.update({ where: { id: pinId }, data: { status: 'AI_WORKING' } });
      this.ai.processInBackground(pinId);
    }
    return message;
  }

  /** Müşteri önizleme için "olmuş" ya da "olmamış" dedi. */
  async decideProposal(user: AuthUser, proposalId: string, decision: 'APPROVED' | 'REJECTED') {
    const proposal = await this.prisma.proposal.findUnique({ where: { id: proposalId } });
    if (!proposal) throw new NotFoundException('Öneri bulunamadı.');
    await this.findAccessiblePin(user, proposal.pinId);
    if (proposal.decision !== 'PENDING') throw new ConflictException('Bu öneri zaten cevaplanmış.');
    return this.ai.decide(proposal, decision);
  }

  /** Developer yorumu "çözüldü" diye kapatır ya da yeniden açar. */
  async updateStatus(user: AuthUser, pinId: string, input: UpdateStatusDto) {
    await this.findAccessiblePin(user, pinId);
    return this.prisma.pin.update({ where: { id: pinId }, data: { status: input.status }, select: PIN_SELECT });
  }

  /**
   * Madde 7 ve 11: AI'ın ya da developer'ın hemen çözemediği istek için iş (task) açılır.
   * Task ve balonun durumu tek işlemde değişir.
   */
  async createTask(user: AuthUser, pinId: string, input: CreateTaskDto) {
    const pin = await this.findAccessiblePin(user, pinId);

    if (input.assigneeId) {
      const assignees = await this.projects.findAssignees(user, pin.projectId);
      if (!assignees.some((assignee) => assignee.id === input.assigneeId)) {
        throw new BadRequestException('Bu kişiye bu projede task atanamaz.');
      }
    }

    const { task, updated } = await this.prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          title: input.title,
          description: input.description,
          projectId: pin.projectId,
          pinId: pin.id,
          assigneeId: input.assigneeId,
        },
      });
      const updated = await tx.pin.update({ where: { id: pin.id }, data: { status: 'TASK_CREATED' }, select: PIN_SELECT });
      return { task, updated };
    });
    this.jira.exportInBackground(task.id);
    return updated;
  }
}
