import type { PinStatus } from '@pin/shared';

type StatusInfo = { label: string; tone: 'terra' | 'green' | 'steel' | 'graphite' };

/** Her durumun adı ve rengi. Tasarımdaki renk dili: toprak = açık, yeşil = hazır/çözüldü, mavi = PR, gri = task. */
export const PIN_STATUS: Record<PinStatus, StatusInfo> = {
  OPEN: { label: 'Açık', tone: 'terra' },
  AI_WORKING: { label: 'AI çalışıyor', tone: 'green' },
  PREVIEW_READY: { label: 'Önizleme hazır', tone: 'green' },
  APPROVED: { label: 'Onaylandı', tone: 'steel' },
  PR_OPEN: { label: 'PR açık', tone: 'steel' },
  WAITING_DEPLOY: { label: 'Yayın bekliyor', tone: 'steel' },
  TASK_CREATED: { label: 'Task', tone: 'graphite' },
  RESOLVED: { label: 'Çözüldü', tone: 'green' },
};
