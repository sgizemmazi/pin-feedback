import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JiraService } from '../jira/jira.service.js';
import { isApplied, patchCss, toCssComment } from './css-patcher.js';
import { planEdit } from './edit-plan.js';
import { GithubService, parseRepo, type RepoRef } from './github.service.js';
import { findRepoPath } from './source-locator.js';
import { isSourceFile, MAX_SOURCE_FILES, pageShowsText, planTextEdit, type TextOnPage } from './text-locator.js';

const SYNC_INTERVAL_MS = 60_000;

/** Kullanıcıya gösterilebilecek, sebebi belli hata. */
class PrError extends Error {}

type TextChange = { from: string; to: string };

type FileEdit = { kind: 'css' | 'text'; path: string; content: string; fileSha: string; summary: string };

/** Eklentinin gönderdiği bilgi: bu yazıya sahip kaç element var, tıklanan kaçıncısı. */
const textOnPageOf = (context: unknown): TextOnPage | null => {
  const match = (context as { textMatch?: { count?: unknown; index?: unknown } } | null)?.textMatch;
  return typeof match?.count === 'number' && typeof match.index === 'number'
    ? { count: match.count, index: match.index }
    : null;
};

const MESSAGES = {
  opened: (number: number) => `PR açıldı (#${number}). Ekip inceleyip birleştirince değişiklik yayına alınacak.`,
  failed: 'Değişikliği onayladın ama otomatik PR açamadım. Ekibe ilettim, bir developer elle yapacak.',
  merged: 'PR birleştirildi. Değişiklik canlı sitede görününce bu yorum kendiliğinden kapanacak.',
  closed: 'PR birleştirilmeden kapatıldı. Ekip konuyu inceleyecek.',
  live: 'Değişiklik artık canlı sitede. Bu yorumu kapattım.',
};

const cssBlock = (selector: string, changes: Record<string, string>) =>
  `${selector} {\n${Object.entries(changes)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n')}\n}`;

/**
 * Madde 6: müşteri "olmuş" deyince PR açılır; balon PR birleşip yayına alınana kadar sitede kalır.
 */
@Injectable()
export class PullRequestsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PullRequestsService.name);
  private timer: NodeJS.Timeout | undefined;
  private isSyncing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
    private readonly jira: JiraService,
  ) {}

  onModuleInit(): void {
    if (!this.github.isConfigured) return;
    // GitHub'ın bize haber vermesi (webhook) için sunucunun internetten erişilebilir olması gerekir.
    // Yerelde çalıştığımız için şimdilik dakikada bir biz soruyoruz.
    this.timer = setInterval(() => void this.sync(), SYNC_INTERVAL_MS);
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  openInBackground(pinId: string, proposalId: string): void {
    void this.open(pinId, proposalId);
  }

  async open(pinId: string, proposalId: string): Promise<void> {
    const pin = await this.prisma.pin.findUniqueOrThrow({
      where: { id: pinId },
      include: {
        project: true,
        messages: { orderBy: { createdAt: 'asc' }, take: 1 },
        proposals: { where: { id: proposalId } },
      },
    });
    const proposal = pin.proposals[0];
    const request = pin.messages[0]?.body ?? '';
    if (!proposal) return;
    const changes = proposal.cssChanges as Record<string, string>;
    const textChange = proposal.textChange as TextChange | null;

    try {
      if (!this.github.isConfigured) throw new PrError('GitHub bağlı değil (GITHUB_TOKEN yok).');
      const repo = parseRepo(pin.project.githubRepo ?? '');
      if (!repo) throw new PrError('Projeye bir GitHub reposu tanımlanmamış.');

      const base = await this.github.getDefaultBranch(repo);
      const files = await this.github.listFiles(repo, base.sha);
      const note = toCssComment(`Pin Feedback #${pin.number}: ${request}`);

      // Her değişiklik bir dosya düzenlemesine dönüşür. Biri bile yapılamazsa PR açılmaz (ya hepsi ya hiçbiri).
      const edits: FileEdit[] = [];
      if (Object.keys(changes).length) edits.push(await this.planCssEdit(repo, base.name, files, pin.elementContext, proposal.targetSelector, changes, note));
      if (textChange) edits.push(await this.planTextFileEdit(repo, base.name, files, pin.elementContext, textChange));

      const branch = `pin-feedback/pin-${pin.number}-${proposal.id.slice(-6)}`;
      await this.github.createBranch(repo, branch, base.sha);
      for (const edit of edits) {
        await this.github.commitFile(repo, {
          branch,
          path: edit.path,
          content: edit.content,
          fileSha: edit.fileSha,
          message: `${edit.kind === 'css' ? 'style' : 'content'}: ${toCssComment(request).slice(0, 60)} (Pin Feedback #${pin.number})`,
        });
      }

      const pr = await this.github.openPullRequest(repo, {
        head: branch,
        base: base.name,
        title: `[Pin Feedback #${pin.number}] ${toCssComment(request).slice(0, 80)}`,
        body: [
          '## Müşteri isteği',
          `> ${request}`,
          '',
          `**Sayfa:** ${pin.pageUrl}`,
          `**Element:** \`${pin.selector}\``,
          '',
          '## Değişiklik',
          ...edits.map((edit) => edit.summary),
          '',
          'Müşteri bu değişikliği sitedeki canlı önizlemede onayladı.',
          'Bu PR Pin Feedback tarafından açıldı. Birleşip yayına alınınca sitedeki yorum kendiliğinden kapanır.',
        ].join('\n'),
      });

      await this.prisma.$transaction([
        this.prisma.pullRequest.create({ data: { number: pr.number, url: pr.url, pinId: pin.id } }),
        this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: MESSAGES.opened(pr.number) } }),
        this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'PR_OPEN' } }),
      ]);
    } catch (error) {
      const reason = error instanceof PrError ? error.message : 'GitHub ile konuşurken bir hata oldu.';
      this.logger.error(`Balon ${pinId} için PR açılamadı: ${reason}`, error instanceof PrError ? undefined : error);
      const approved = [
        Object.keys(changes).length ? cssBlock(proposal.targetSelector, changes) : '',
        textChange ? `Yazı: “${textChange.from}” → “${textChange.to}”` : '',
      ].filter(Boolean).join('\n\n');
      const [task] = await this.prisma.$transaction([
        this.prisma.task.create({
          data: {
            title: `PR açılamadı: ${request.slice(0, 100)}`,
            description: `${reason}\n\nMüşterinin onayladığı değişiklik:\n${approved}`,
            projectId: pin.projectId,
            pinId: pin.id,
          },
        }),
        this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: MESSAGES.failed } }),
        this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'TASK_CREATED' } }),
      ]);
      this.jira.exportInBackground(task.id);
    }
  }

  /** CSS değişikliği: tarayıcıdaki stil dosyasını repoda bul, kuralı postcss ile düzenle. */
  private async planCssEdit(
    repo: RepoRef,
    branch: string,
    files: string[],
    context: unknown,
    targetSelector: string,
    changes: Record<string, string>,
    note: string,
  ): Promise<FileEdit> {
    const plan = planEdit(context, targetSelector);
    if (!plan) throw new PrError('Değişikliğin yazılacağı CSS dosyası bulunamadı (stil <style> etiketinde ya da başka bir domainde olabilir).');
    const path = findRepoPath(plan.sourceHref, files);
    if (!path) throw new PrError(`${plan.sourceHref} adresindeki dosya repoda bulunamadı.`);

    const file = await this.github.readFile(repo, path, branch);
    const patched = patchCss(file.content, plan.selector, changes, note);
    const how = patched.mode === 'updated-rule' ? 'mevcut kural güncellendi' : 'dosyanın sonuna yeni kural eklendi';
    return {
      kind: 'css',
      path,
      content: patched.content,
      fileSha: file.sha,
      summary: [
        '```css',
        cssBlock(plan.selector, changes),
        '```',
        `Dosya: \`${path}\` (${how})`,
        patched.mode === 'appended-rule'
          ? "> Yeni kural sadece tıklanan elementi hedefliyor. Birleştirmeden önce daha sade bir selector'a taşımak isteyebilirsin."
          : '',
      ].join('\n'),
    };
  }

  /** Yazı değişikliği: yazıyı kaynak dosyalarda ara; tek ve kesin bir yerde bulursan değiştir. */
  private async planTextFileEdit(
    repo: RepoRef,
    branch: string,
    files: string[],
    context: unknown,
    change: TextChange,
  ): Promise<FileEdit> {
    const onPage = textOnPageOf(context);
    if (!onPage) throw new PrError('Yazının sayfadaki yeri bilinmiyor.');

    const sources = files.filter(isSourceFile);
    if (sources.length > MAX_SOURCE_FILES) throw new PrError('Repoda çok fazla kaynak dosya var; yazının yeri güvenle bulunamadı.');
    const contents = await Promise.all(
      sources.map(async (path) => ({ path, ...(await this.github.readFile(repo, path, branch)) })),
    );

    const edit = planTextEdit(contents, change.from, change.to, onPage);
    if (!edit) throw new PrError(`“${change.from}” yazısı kaynak dosyalarda tek ve kesin bir yerde bulunamadı.`);
    const fileSha = contents.find((file) => file.path === edit.path)!.sha;
    return {
      kind: 'text',
      path: edit.path,
      content: edit.content,
      fileSha,
      summary: `Yazı: “${change.from}” → “${change.to}” (\`${edit.path}\`, sayfadaki ${onPage.index + 1}. “${change.from}”)`,
    };
  }

  /** Açık ve birleşmiş PR'ları kontrol eder. */
  async sync(): Promise<void> {
    if (this.isSyncing) return;
    this.isSyncing = true;
    try {
      const pullRequests = await this.prisma.pullRequest.findMany({
        where: { status: { in: ['OPEN', 'MERGED'] } },
        include: { pin: { include: { project: true, proposals: { where: { decision: 'APPROVED' }, orderBy: { createdAt: 'desc' }, take: 1 } } } },
      });
      for (const pullRequest of pullRequests) {
        try {
          if (pullRequest.status === 'OPEN') await this.checkMerge(pullRequest);
          else await this.checkLive(pullRequest);
        } catch (error) {
          this.logger.warn(`PR #${pullRequest.number} kontrol edilemedi: ${error instanceof Error ? error.message : error}`);
        }
      }
    } finally {
      this.isSyncing = false;
    }
  }

  private async checkMerge(pullRequest: SyncedPullRequest): Promise<void> {
    const repo = parseRepo(pullRequest.pin.project.githubRepo ?? '');
    if (!repo) return;
    const state = await this.github.getPullRequestState(repo, pullRequest.number);
    if (state === 'open') return;

    if (state === 'merged') {
      await this.prisma.$transaction([
        this.prisma.pullRequest.update({ where: { id: pullRequest.id }, data: { status: 'MERGED' } }),
        this.prisma.message.create({ data: { pinId: pullRequest.pinId, authorType: 'AI', body: MESSAGES.merged } }),
        this.prisma.pin.update({ where: { id: pullRequest.pinId }, data: { status: 'WAITING_DEPLOY' } }),
      ]);
      return;
    }
    const [, task] = await this.prisma.$transaction([
      this.prisma.pullRequest.update({ where: { id: pullRequest.id }, data: { status: 'CLOSED' } }),
      this.prisma.task.create({
        data: { title: `PR #${pullRequest.number} birleştirilmeden kapatıldı`, projectId: pullRequest.pin.projectId, pinId: pullRequest.pinId },
      }),
      this.prisma.message.create({ data: { pinId: pullRequest.pinId, authorType: 'AI', body: MESSAGES.closed } }),
      this.prisma.pin.update({ where: { id: pullRequest.pinId }, data: { status: 'TASK_CREATED' } }),
    ]);
    this.jira.exportInBackground(task.id);
  }

  /** Birleşen değişiklik canlı sitenin CSS dosyasında görünüyor mu? */
  /**
   * Güvenlik: sunucu sadece projenin kendi sitesinden dosya çeker.
   * Müşterinin gönderdiği bir adres sunucuyu iç ağdaki başka bir yere yönlendiremesin (SSRF).
   */
  private async fetchFromSite(url: string, siteUrl: string): Promise<string | null> {
    if (new URL(url).origin !== new URL(siteUrl).origin) return null;
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    return response.ok ? response.text() : null;
  }

  private async checkLive(pullRequest: SyncedPullRequest): Promise<void> {
    const { pin } = pullRequest;
    const proposal = pin.proposals[0];
    if (!proposal) return;
    const changes = proposal.cssChanges as Record<string, string>;
    const textChange = proposal.textChange as TextChange | null;

    if (Object.keys(changes).length) {
      const plan = planEdit(pin.elementContext, proposal.targetSelector);
      const css = plan ? await this.fetchFromSite(plan.sourceHref, pin.project.siteUrl) : null;
      if (!plan || css === null || !isApplied(css, plan.selector, changes)) return;
    }
    if (textChange) {
      const html = await this.fetchFromSite(pin.pageUrl, pin.project.siteUrl);
      if (html === null || !pageShowsText(html, textChange.to)) return;
    }

    await this.prisma.$transaction([
      this.prisma.pullRequest.update({ where: { id: pullRequest.id }, data: { status: 'DEPLOYED' } }),
      this.prisma.message.create({ data: { pinId: pin.id, authorType: 'AI', body: MESSAGES.live } }),
      this.prisma.pin.update({ where: { id: pin.id }, data: { status: 'RESOLVED' } }),
    ]);
  }
}

type SyncedPullRequest = Awaited<ReturnType<PrismaService['pullRequest']['findMany']>>[number] & {
  pin: {
    id: string;
    projectId: string;
    pageUrl: string;
    elementContext: unknown;
    project: { githubRepo: string | null; siteUrl: string };
    proposals: { targetSelector: string; cssChanges: unknown; textChange: unknown }[];
  };
};
