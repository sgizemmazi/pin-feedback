import { Logger, Module } from '@nestjs/common';
import { GithubModule } from '../github/github.module.js';
import { AI_ANALYST, type AiAnalyst } from './analyst.types.js';
import { ClaudeAnalyst } from './claude-analyst.js';
import { FakeAnalyst } from './fake-analyst.js';
import { FeedbackAiService } from './feedback-ai.service.js';

const DEFAULT_MODEL = 'claude-sonnet-5-5';

/** .env'de ANTHROPIC_API_KEY varsa gerçek Claude, yoksa taklit AI kullanılır. */
const createAnalyst = (): AiAnalyst => {
  const logger = new Logger('AiModule');
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    logger.warn('ANTHROPIC_API_KEY yok: taklit AI kullanılıyor.');
    return new FakeAnalyst();
  }
  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  logger.log(`Claude kullanılıyor (${model}).`);
  return new ClaudeAnalyst(apiKey, model);
};

@Module({
  imports: [GithubModule],
  providers: [{ provide: AI_ANALYST, useFactory: createAnalyst }, FeedbackAiService],
  exports: [FeedbackAiService],
})
export class AiModule {}
