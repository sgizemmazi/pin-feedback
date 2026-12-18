import { Inject, Injectable, Logger } from '@nestjs/common';
import { PullRequestsService } from '../github/pull-requests.service.js';
import { JiraService } from '../jira/jira.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PIN_SELECT } from '../pins/pin-select.js';
import { AI_ANALYST, type AiAnalyst, type AnalystDecision, type AnalystInput } from './analyst.types.js';
import { sanitizeChanges, sanitizeText } from './css-safety.js';

/** Madde 10: müşteri iki kez "olmamış" derse konu developer'a gider. */
export const MAX_REJECTIONS = 2;

const MESSAGES = {
  approved: 'Harika! Değişikliği ekibe PR olarak hazırlatıyorum.',
  rejected: 'Anladım. Neyi farklı yapmamı istersin?',
  tooManyRejections: 'İstediğin sonuca ulaşamadım. Konuyu ekibe ilettim, bir developer inceleyecek.',
  failed: 'Bu isteği şu an işleyemedim. Ekip yorumunu görecek.',
};

/** Eklentinin gönderdiği bağlamdan elementin yazısı. Yazı sadece içinde başka element yoksa değiştirilebilir. */
const elementTextOf = (context: unknown): { text: string | null; textEditable: boolean } => {
  const value = context as { text?: unknown; textEditable?: unknown } | null;
  const text = typeof value?.text === 'string' && value.text.trim() ? value.text.trim() : null;
  return { text, textEditable: Boolean(text) && value?.textEditable === true };
};

type PinForAi = NonNullable<Awaited<ReturnType<FeedbackAiService['loadPin']>>>;

/**
 * AI analistin iş akışı (madde 6, 10, 11):
 * yorumu okur → CSS önerisi, soru ya da task kararı verir → sonucu veritabanına yazar.
 */
@Injectable()
export class FeedbackAiService {
  private readonly logger = new Logger(FeedbackAiService.name);
  /** Aynı balon için aynı anda iki AI işi çalışmasın. */
  private readonly running = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_ANALYST) private readonly analyst: AiAnalyst,
    private readonly pullRequests: PullRequestsService,
    private readonly jira: JiraService,
  ) {}

  /**
   * Arka planda çalışır: çağıran beklemez.
   * İleride (Faz 5) bu iş bir kuyruğa (BullMQ) taşınacak; sunucu yeniden başlarsa iş kaybolmasın diye.
   */
  processInBackground(pinId: string): void {
    void this.process(pinId);
  }

  async process(pinId: string): Promise<void> {
    if (this.running.has(pinId)) return;
    this.running.add(pinId);
    try {
      await this.prisma.pin.update({ where: { id: pinId }, data: { status: 'AI_WORKING' } });
      const pin = await this.loadPin(pinId);
      if (!pin) return;
      const decision = await this.analyst.analyze(this.buildInput(pin));
      await this.apply(pin, decision);
    } catch (error) {
      this.logger.error(`Balon ${pinId} işlenemedi`, error instanceof Error ? error.stack : error);
      await this.prisma.$transaction([
        this.prisma.message.create({ data: { pinId, authorType: 'AI', body: MESSAGES.failed } }),
        this.prisma.pin.update({ where: { id: pinId }, data: { status: 'OPEN' } }),
      ]);
    } finally {
      this.running.delete(pinId);
    }
  }

  private loadPin(pinId: string) {
    return this.prisma.pin.findUnique({
      where: { id: pinId },
      include: {
        messages: { orderBy: { createdAt: 'asc' }, include: { author: { select: { role: true } } } },
        proposals: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  private buildInput(pin: PinForAi): AnalystInput {
    return {
      conversation: pin.messages.map((message) => ({
        from: message.authorType === 'AI' ? 'ai' : message.author?.role === 'CLIENT' ? 'client' : 'team',
        text: message.body,
      })),
      element: {
        selector: pin.selector,
        textSnippet: pin.textSnippet,
        pageUrl: pin.pageUrl,
        ...elementTextOf(pin.elementContext),
      },
      context: pin.elementContext,
      previousProposals: pin.proposals.map((proposal) => ({
        targetSelector: proposal.targetSelector,
        changes: proposal.cssChanges as Record<string, string>,
        textChange: proposal.textChange as { from: string; to: string } | null,
        decision: proposal.decision,
      })),
    };
  }

  private async apply(pin: PinForAi, decision: AnalystDecision): Promise<void> {
    if (decision.type === 'ui_change') {
      const changes = sanitizeChanges(decision.changes);
      const { text, textEditable } = elementTextOf(pin.elementContext);
      const newText = textEditable && text ? sanitizeText(decision.newText) : null;
      const textChange = newText && newText !== text ? { from: text!, to: newText } : null;
      // Güvenli bir değişiklik kalmadıysa AI'ın yapamayacağı bir iştir.
      if (!Object.keys(changes).length && !textChange) {
        return this.createTask(pin, pin.messages[0]?.body.slice(0, 120) ?? 'Müşteri isteği', MESSAGES.failed);
      }
      await this.prisma.$transaction([
        // Yeni öneri gelince cevapsız kalan eski öneri "olmamış" sayılır.
        this.prisma.proposal.updateMany({ where: { pinId: pin.id, decision: 'PENDING' }, data: { decision: 'REJECTED' } }),
        this.prisma.proposal.create({
          data: {
            pinId: pin.id,
            cssChanges: changes,
            targetSelector: decision.targetSelector,
            textChange: textChange ?? undefined,
          },
        }),
        this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: decision.reply } }),
        this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'PREVIEW_READY' } }),
      ]);
      return;
    }

    if (decision.type === 'question') {
      await this.prisma.$transaction([
        this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: decision.reply } }),
        this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'OPEN' } }),
      ]);
      return;
    }

    await this.createTask(pin, decision.taskTitle, decision.reply);
  }

  private async createTask(pin: { id: string; projectId: string }, title: string, reply: string): Promise<void> {
    const [task] = await this.prisma.$transaction([
      this.prisma.task.create({ data: { title, projectId: pin.projectId, pinId: pin.id } }),
      this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: reply } }),
      this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'TASK_CREATED' } }),
    ]);
    this.jira.exportInBackground(task.id);
  }

  /** Müşteri önizlemeye "olmuş" ya da "olmamış" dedi. */
  async decide(proposal: { id: string; pinId: string }, decision: 'APPROVED' | 'REJECTED') {
    const pin = await this.prisma.pin.findUniqueOrThrow({ where: { id: proposal.pinId } });
    await this.prisma.proposal.update({ where: { id: proposal.id }, data: { decision } });

    if (decision === 'APPROVED') {
      await this.prisma.$transaction([
        this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: MESSAGES.approved } }),
        this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'APPROVED' } }),
      ]);
      // Madde 10: "olmuş" → PR. Arka planda çalışır; bitince durum "PR açık" olur.
      this.pullRequests.openInBackground(pin.id, proposal.id);
    } else {
      const rejections = await this.prisma.proposal.count({ where: { pinId: pin.id, decision: 'REJECTED' } });
      if (rejections >= MAX_REJECTIONS) {
        const firstMessage = await this.prisma.message.findFirst({ where: { pinId: pin.id }, orderBy: { createdAt: 'asc' } });
        await this.createTask(pin, firstMessage?.body.slice(0, 120) ?? 'Müşteri isteği', MESSAGES.tooManyRejections);
      } else {
        await this.prisma.$transaction([
          this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: MESSAGES.rejected } }),
          this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'OPEN' } }),
        ]);
      }
    }
    return this.prisma.pin.findUniqueOrThrow({ where: { id: pin.id }, select: PIN_SELECT });
  }
}
