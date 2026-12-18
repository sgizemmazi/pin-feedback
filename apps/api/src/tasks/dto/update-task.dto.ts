import { IsIn } from 'class-validator';

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;

export class UpdateTaskDto {
  @IsIn(TASK_STATUSES, { message: 'Durum TODO, IN_PROGRESS ya da DONE olmalı.' })
  status: (typeof TASK_STATUSES)[number];
}
