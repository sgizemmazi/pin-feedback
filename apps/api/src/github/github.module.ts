import { Module } from '@nestjs/common';
import { GithubService } from './github.service.js';
import { PullRequestsService } from './pull-requests.service.js';

@Module({
  providers: [GithubService, PullRequestsService],
  exports: [PullRequestsService],
})
export class GithubModule {}
