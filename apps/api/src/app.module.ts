import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { PinsModule } from './pins/pins.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { JiraModule } from './jira/jira.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [PrismaModule, JiraModule, AuthModule, ProjectsModule, PinsModule, UsersModule, TasksModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
