import { Controller, Get } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  /** GET /projects → kişinin görmeye yetkili olduğu projeler */
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.projects.findVisibleTo(user);
  }
}
