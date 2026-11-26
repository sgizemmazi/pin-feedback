import { Controller, Get, Param } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  /** GET /projects → kişinin görmeye yetkili olduğu projeler */
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.projects.findVisibleTo(user);
  }

  /** GET /projects/:projectId/assignees → task atanabilecek kişiler */
  @Roles('ADMIN', 'DEVELOPER')
  @Get(':projectId/assignees')
  assignees(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string) {
    return this.projects.findAssignees(user, projectId);
  }
}
