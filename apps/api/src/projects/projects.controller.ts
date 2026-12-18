import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { CreateProjectDto, SetMembersDto, UpdateProjectDto } from './dto/project.dto.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  /** GET /projects → kişinin görmeye yetkili olduğu projeler */
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.projects.findVisibleTo(user);
  }

  /** GET /projects/admin → yönetim ekranı: bütün projeler, ayarları ve üyeleri */
  @Roles('ADMIN')
  @Get('admin')
  listForAdmin(@CurrentUser() user: AuthUser) {
    return this.projects.listForAdmin(user);
  }

  /** POST /projects → yeni proje */
  @Roles('ADMIN')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() input: CreateProjectDto) {
    return this.projects.create(user, input);
  }

  /** PATCH /projects/:projectId → proje ayarlarını değiştir */
  @Roles('ADMIN')
  @Patch(':projectId')
  update(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string, @Body() input: UpdateProjectDto) {
    return this.projects.update(user, projectId, input);
  }

  /** PUT /projects/:projectId/members → üye listesini kaydet */
  @Roles('ADMIN')
  @Put(':projectId/members')
  setMembers(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string, @Body() input: SetMembersDto) {
    return this.projects.setMembers(user, projectId, input.userIds);
  }

  /** GET /projects/:projectId/assignees → task atanabilecek kişiler */
  @Roles('ADMIN', 'DEVELOPER')
  @Get(':projectId/assignees')
  assignees(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string) {
    return this.projects.findAssignees(user, projectId);
  }
}
