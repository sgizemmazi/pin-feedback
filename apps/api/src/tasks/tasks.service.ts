import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

const MY_TASK_SELECT = {
  id: true,
  title: true,
  description: true,
  status: true,
  jiraKey: true,
  createdAt: true,
  project: { select: { id: true, name: true } },
  pin: { select: { id: true, number: true } },
} as const;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  /** Kişiye atanmış task'lar: önce bitmemiş olanlar, sonra en yeniler. */
  async findMine(user: AuthUser) {
    const tasks = await this.prisma.task.findMany({
      where: { assigneeId: user.id, project: { organizationId: user.organizationId } },
      select: MY_TASK_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    const order = { IN_PROGRESS: 0, TODO: 1, DONE: 2 } as const;
    return tasks.sort((a, b) => order[a.status] - order[b.status]);
  }

  /**
   * Task'ın durumunu değiştirir.
   * Task'ı sadece atanan kişi ya da firmanın yöneticisi değiştirebilir.
   * Başkasının task'ı "yok" sayılır, var olduğu ele verilmez.
   */
  async updateStatus(user: AuthUser, taskId: string, input: UpdateTaskDto) {
    const canEdit = user.role === 'ADMIN' ? {} : { assigneeId: user.id };
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId: user.organizationId }, ...canEdit },
      select: { id: true },
    });
    if (!task) throw new NotFoundException('Task bulunamadı.');
    return this.prisma.task.update({ where: { id: taskId }, data: { status: input.status }, select: MY_TASK_SELECT });
  }
}
