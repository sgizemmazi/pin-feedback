/** Tipler eklenti, dashboard ve API arasında ortaktır. */

export type PinStatus =
  | 'open'
  | 'ai_working'
  | 'preview_ready'
  | 'pr_open'
  | 'waiting_deploy'
  | 'task_created'
  | 'resolved';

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
