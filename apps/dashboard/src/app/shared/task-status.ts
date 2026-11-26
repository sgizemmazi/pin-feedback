import type { TaskStatus } from '@pin/shared';

export const TASK_STATUS: Record<TaskStatus, string> = {
  TODO: 'Yapılacak',
  IN_PROGRESS: 'Devam ediyor',
  DONE: 'Bitti',
};
