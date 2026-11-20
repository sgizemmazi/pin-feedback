import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { PinsController } from './pins.controller.js';
import { PinsService } from './pins.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [PinsController],
  providers: [PinsService],
})
export class PinsModule {}
