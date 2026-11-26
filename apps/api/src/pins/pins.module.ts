import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { PinsController } from './pins.controller.js';
import { PinsService } from './pins.service.js';

@Module({
  imports: [ProjectsModule, AiModule],
  controllers: [PinsController],
  providers: [PinsService],
})
export class PinsModule {}
