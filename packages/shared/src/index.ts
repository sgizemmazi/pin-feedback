/** Tipler eklenti, dashboard ve API arasında ortaktır. */

/** Veritabanındaki PinStatus ile birebir aynı olmalı. */
export type PinStatus =
  | 'OPEN'
  | 'AI_WORKING'
  | 'PREVIEW_READY'
  | 'APPROVED'
  | 'PR_OPEN'
  | 'WAITING_DEPLOY'
  | 'TASK_CREATED'
  | 'RESOLVED';

/** Tıklanan elementi sayfa değişse bile yeniden bulabilmek için birden fazla çapa. */
export interface ElementAnchor {
  selector: string;
  textSnippet: string | null;
  tagName: string;
  /** Sayfaya göre yüzde cinsinden konum: selector kırılırsa son çare. */
  relativePosition: { x: number; y: number };
}

/** Elemente uygulanan bir CSS kuralı ve geldiği dosya. */
export interface MatchedCssRule {
  selectorText: string;
  /** Dış CSS dosyasıysa URL, <style> etiketiyse null. */
  sourceHref: string | null;
  /** Kuralın sadece bu elementi etkileyen özellikleri. */
  declarations: Record<string, string>;
  /** Bu selector sayfada kaç elementi etkiliyor. */
  affectedElementCount: number;
  /** CORS nedeniyle okunamayan dosyalar için. */
  unreadable?: boolean;
}

export interface ElementInspection {
  anchor: ElementAnchor;
  inlineStyle: Record<string, string>;
  matchedRules: MatchedCssRule[];
  computed: Record<string, string>;
}

// ---------- API'den gelen veriler ----------

export type Role = 'ADMIN' | 'DEVELOPER' | 'CLIENT';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ApiProject {
  id: string;
  name: string;
  siteUrl: string;
  _count: { pins: number };
}

export interface ApiMessage {
  id: string;
  body: string;
  authorType: 'USER' | 'AI';
  createdAt: string;
  author: { name: string; role: Role } | null;
}

export interface ApiPin {
  id: string;
  number: number;
  pageUrl: string;
  selector: string;
  textSnippet: string | null;
  positionX: number;
  positionY: number;
  status: PinStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: { name: string };
  messages: ApiMessage[];
  proposals: ApiProposal[];
  pullRequests: ApiPullRequest[];
  tasks: ApiTask[];
}

export interface ApiPullRequest {
  id: string;
  number: number;
  url: string;
  status: 'OPEN' | 'MERGED' | 'DEPLOYED' | 'CLOSED';
}

export type ProposalDecision = 'PENDING' | 'APPROVED' | 'REJECTED';

/** AI'ın "şöyle olsun mu?" önerisi. */
export interface ApiProposal {
  id: string;
  cssChanges: Record<string, string>;
  targetSelector: string;
  /** Yazı değişikliği; her zaman sadece tıklanan elemente uygulanır. */
  textChange: { from: string; to: string } | null;
  decision: ProposalDecision;
  createdAt: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface ApiTask {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: string;
  assignee: { name: string } | null;
  jiraKey: string | null;
}

/** "Bana atanan işler" sayfasındaki bir task. */
export interface ApiMyTask {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  jiraKey: string | null;
  createdAt: string;
  project: { id: string; name: string };
  pin: { id: string; number: number } | null;
}

/** Yönetim ekranında proje: ayarları ve üyeleriyle. */
export interface ApiAdminProject {
  id: string;
  name: string;
  siteUrl: string;
  githubRepo: string | null;
  jiraProjectKey: string | null;
  createdAt: string;
  _count: { pins: number };
  members: { id: string; name: string; email: string; role: Role }[];
}

/** Yönetim ekranında kullanıcı ve üye olduğu projeler. */
export interface ApiAdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  projects: { id: string; name: string }[];
}

export interface ApiAssignee {
  id: string;
  name: string;
  role: Role;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

/** Yorum anındaki ekran görüntüsü. Eski yorumlarda yoktur. */
export interface ApiScreenshot {
  dataUrl: string | null;
  meta: {
    rect: { x: number; y: number; width: number; height: number };
    viewport: { width: number; height: number };
  } | null;
}
