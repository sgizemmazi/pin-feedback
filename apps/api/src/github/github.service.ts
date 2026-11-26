import { Injectable, Logger } from '@nestjs/common';
import { Octokit } from '@octokit/rest';

export type RepoRef = { owner: string; repo: string };

export const parseRepo = (fullName: string): RepoRef | null => {
  const [owner, repo] = fullName.trim().split('/');
  return owner && repo ? { owner, repo } : null;
};

/**
 * GitHub ile konuşan tek yer.
 * İlk sürümde .env'deki GITHUB_TOKEN kullanılır. Gerçek üründe her firma kendi
 * GitHub App kurulumunu bağlar; o zaman sadece bu dosya değişir.
 */
@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);
  private readonly octokit: Octokit | null;

  constructor() {
    const token = process.env.GITHUB_TOKEN;
    this.octokit = token ? new Octokit({ auth: token }) : null;
    if (!token) this.logger.warn('GITHUB_TOKEN yok: onaylanan değişiklikler PR yerine task olarak açılacak.');
  }

  get isConfigured(): boolean {
    return this.octokit !== null;
  }

  private get client(): Octokit {
    if (!this.octokit) throw new Error('GitHub bağlı değil (GITHUB_TOKEN yok).');
    return this.octokit;
  }

  async getDefaultBranch(ref: RepoRef): Promise<{ name: string; sha: string }> {
    const { data: repo } = await this.client.repos.get(ref);
    const { data: branch } = await this.client.repos.getBranch({ ...ref, branch: repo.default_branch });
    return { name: repo.default_branch, sha: branch.commit.sha };
  }

  async listFiles(ref: RepoRef, sha: string): Promise<string[]> {
    const { data } = await this.client.git.getTree({ ...ref, tree_sha: sha, recursive: 'true' });
    return data.tree.filter((item) => item.type === 'blob' && item.path).map((item) => item.path!);
  }

  async readFile(ref: RepoRef, path: string, branch: string): Promise<{ content: string; sha: string }> {
    const { data } = await this.client.repos.getContent({ ...ref, path, ref: branch });
    if (Array.isArray(data) || data.type !== 'file') throw new Error(`${path} bir dosya değil.`);
    return { content: Buffer.from(data.content, 'base64').toString('utf8'), sha: data.sha };
  }

  async createBranch(ref: RepoRef, name: string, fromSha: string): Promise<void> {
    await this.client.git.createRef({ ...ref, ref: `refs/heads/${name}`, sha: fromSha });
  }

  async commitFile(
    ref: RepoRef,
    input: { branch: string; path: string; content: string; fileSha: string; message: string },
  ): Promise<void> {
    await this.client.repos.createOrUpdateFileContents({
      ...ref,
      branch: input.branch,
      path: input.path,
      message: input.message,
      content: Buffer.from(input.content, 'utf8').toString('base64'),
      sha: input.fileSha,
    });
  }

  async openPullRequest(
    ref: RepoRef,
    input: { head: string; base: string; title: string; body: string },
  ): Promise<{ number: number; url: string }> {
    const { data } = await this.client.pulls.create({ ...ref, ...input });
    return { number: data.number, url: data.html_url };
  }

  async getPullRequestState(ref: RepoRef, number: number): Promise<'open' | 'merged' | 'closed'> {
    const { data } = await this.client.pulls.get({ ...ref, pull_number: number });
    if (data.merged) return 'merged';
    return data.state === 'open' ? 'open' : 'closed';
  }
}
