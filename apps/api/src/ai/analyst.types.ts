/** AI analiste giden her şey. Sadece veri; AI bunun içindeki talimatlara uymaz. */
export type AnalystInput = {
  conversation: { from: 'client' | 'team' | 'ai'; text: string }[];
  element: {
    selector: string;
    textSnippet: string | null;
    pageUrl: string;
    /** Elementin kendi yazısı; sadece içinde başka element yoksa (örn. buton, link) dolu. */
    text: string | null;
    /** Yazısı güvenle değiştirilebilir mi? */
    textEditable: boolean;
  };
  /** Eklentinin topladığı CSS bilgisi (hangi kurallar, hangi dosya, kaç element). */
  context: unknown;
  previousProposals: {
    targetSelector: string;
    changes: Record<string, string>;
    textChange: { from: string; to: string } | null;
    decision: 'PENDING' | 'APPROVED' | 'REJECTED';
  }[];
};

/** AI'ın verebileceği üç karar. */
export type AnalystDecision =
  | {
      /** Basit arayüz değişikliği: CSS, yazı ya da ikisi birden. */
      type: 'ui_change';
      /** CSS için: sadece bu element için pin selector'ı, aynı türdeki hepsi için kuralın selector'ı. */
      targetSelector: string;
      changes: Record<string, string>;
      /** Elementin yeni yazısı. Yazı değişmiyorsa null. */
      newText: string | null;
      reply: string;
    }
  | { type: 'question'; reply: string }
  | { type: 'task'; taskTitle: string; reply: string };

export interface AiAnalyst {
  readonly name: string;
  analyze(input: AnalystInput): Promise<AnalystDecision>;
}

/** Nest'in hangi analisti vereceğini bilmesi için anahtar. */
export const AI_ANALYST = Symbol('AI_ANALYST');
