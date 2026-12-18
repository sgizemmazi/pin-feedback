import { Global, Module } from '@nestjs/common';
import { JiraService } from './jira.service.js';

/** Global: task açan her servis (AI, GitHub, pinler) Jira'yı ayrıca import etmeden kullanır. */
@Global()
@Module({ providers: [JiraService], exports: [JiraService] })
export class JiraModule {}
