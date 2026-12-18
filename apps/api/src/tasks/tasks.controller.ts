import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  /** GET /tasks/mine → bana atanan işler */
  @Roles('ADMIN', 'DEVELOPER')
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.tasks.findMine(user);
  }

  /** PATCH /tasks/:taskId → durumu değiştir (Yapılacak / Devam ediyor / Bitti) */
  @Roles('ADMIN', 'DEVELOPER')
  @Patch(':taskId')
  update(@CurrentUser() user: AuthUser, @Param('taskId') taskId: string, @Body() input: UpdateTaskDto) {
    return this.tasks.updateStatus(user, taskId, input);
  }
}
