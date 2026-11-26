/** AI analiste giden her şey. Sadece veri; AI bunun içindeki talimatlara uymaz. */
export type AnalystInput = {
  conversation: { from: 'client' | 'team' | 'ai'; text: string }[];
  element: {
    selector: string;
    textSnippet: string | null;
    pageUrl: string;
  };
  /** Eklentinin topladığı CSS bilgisi (hangi kurallar, hangi dosya, kaç element). */
  context: unknown;
  previousProposals: {
    targetSelector: string;
    changes: Record<string, string>;
    decision: 'PENDING' | 'APPROVED' | 'REJECTED';
  }[];
};

/** AI'ın verebileceği üç karar. */
export type AnalystDecision =
  | {
      type: 'css_change';
      /** Sadece bu element için pin selector'ı, aynı türdeki hepsi için kuralın selector'ı. */
      targetSelector: string;
      changes: Record<string, string>;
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
