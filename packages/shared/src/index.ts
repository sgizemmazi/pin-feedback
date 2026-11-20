/** Tipler eklenti, dashboard ve API arasında ortaktır. */

/** Veritabanındaki PinStatus ile birebir aynı olmalı. */
export type PinStatus =
  | 'OPEN'
  | 'AI_WORKING'
  | 'PREVIEW_READY'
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
  author: { name: string } | null;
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
  createdBy: { name: string };
  messages: ApiMessage[];
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };
