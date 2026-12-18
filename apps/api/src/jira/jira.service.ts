import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { buildJiraIssue } from './jira-issue.js';

type JiraConfig = { baseUrl: string; email: string; token: string; issueType: string };

/** .env'de JIRA_BASE_URL, JIRA_EMAIL ve JIRA_API_TOKEN varsa Jira açıktır. */
const readConfig = (): JiraConfig | null => {
  const baseUrl = process.env.JIRA_BASE_URL?.trim().replace(/\/+$/, '');
  const email = process.env.JIRA_EMAIL?.trim();
  const token = process.env.JIRA_API_TOKEN?.trim();
  if (!baseUrl || !email || !token) return null;
  return { baseUrl, email, token, issueType: process.env.JIRA_ISSUE_TYPE?.trim() || 'Task' };
};

/**
 * Madde 3'teki "opsiyonel Jira": projenin Jira anahtarı varsa,
 * Pin Feedback'te açılan her task Jira'da da bir issue olur ve anahtarı (örn. ATL-12) task'a yazılır.
 * Jira'ya ulaşılamazsa task yine Pin Feedback'te kalır; iş kaybolmaz.
 */
@Injectable()
export class JiraService {
  private readonly logger = new Logger(JiraService.name);
  private readonly config = readConfig();

  constructor(private readonly prisma: PrismaService) {
    if (this.config) this.logger.log(`Jira açık (${this.config.baseUrl}).`);
  }

  get isConfigured(): boolean {
    return this.config !== null;
  }

  /** Arka planda çalışır: task'ı açan istek Jira'yı beklemez. */
  exportInBackground(taskId: string): void {
    if (!this.config) return;
    void this.export(taskId).catch((error) =>
      this.logger.error(`Task ${taskId} Jira'ya gönderilemedi: ${error instanceof Error ? error.message : error}`),
    );
  }

  async export(taskId: string): Promise<string | null> {
    const config = this.config;
    if (!config) return null;

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        title: true,
        description: true,
        jiraKey: true,
        project: { select: { jiraProjectKey: true } },
        pin: { select: { number: true, pageUrl: true } },
      },
    });
    // Projenin Jira anahtarı yoksa ya da zaten gönderildiyse yapacak bir şey yok.
    if (!task?.project.jiraProjectKey || task.jiraKey) return task?.jiraKey ?? null;

    const body = buildJiraIssue({
      projectKey: task.project.jiraProjectKey,
      issueType: config.issueType,
      title: task.title,
      description: task.description,
      context: task.pin ? `Pin #${task.pin.number} · ${task.pin.pageUrl}` : null,
    });

    const response = await fetch(`${config.baseUrl}/rest/api/3/issue`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.email}:${config.token}`).toString('base64')}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      // Jira hata mesajını kısaltıp loglarız; token asla loga yazılmaz.
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`Jira ${response.status}: ${detail}`);
    }

    const { key } = (await response.json()) as { key?: string };
    if (!key) throw new Error('Jira cevabında issue anahtarı yok.');
    await this.prisma.task.update({ where: { id: taskId }, data: { jiraKey: key } });
    this.logger.log(`Task ${taskId} → Jira ${key}`);
    return key;
  }

  /** Dashboard'da "ATL-12" anahtarını Jira'daki sayfaya bağlamak için. */
  issueUrl(key: string): string | null {
    return this.config ? `${this.config.baseUrl}/browse/${key}` : null;
  }
}
