import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreatePinDto } from './dto/create-pin.dto.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { DecideProposalDto } from './dto/decide-proposal.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { PinsService } from './pins.service.js';

@Controller()
export class PinsController {
  constructor(private readonly pins: PinsService) {}

  /**
   * GET /projects/:projectId/pins
   *   ?pageUrl=...            → sadece o sayfadakiler (eklenti)
   *   ?includeResolved=true   → çözülmüşler de gelsin (dashboard)
   */
  @Get('projects/:projectId/pins')
  list(
    @CurrentUser() user: AuthUser,
    @Param('projectId') projectId: string,
    @Query('pageUrl') pageUrl?: string,
    @Query('includeResolved') includeResolved?: string,
  ) {
    return this.pins.list(user, projectId, { pageUrl, includeResolved: includeResolved === 'true' });
  }

  /** POST /projects/:projectId/pins → yeni balon + ilk mesaj */
  @Post('projects/:projectId/pins')
  create(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string, @Body() body: CreatePinDto) {
    return this.pins.create(user, projectId, body);
  }

  /** GET /pins/:pinId → tek balon (eklenti AI'ı beklerken bunu sorar) */
  @Get('pins/:pinId')
  findOne(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string) {
    return this.pins.findOne(user, pinId);
  }

  /** GET /pins/:pinId/screenshot → { dataUrl, meta } (yoksa dataUrl null) */
  @Get('pins/:pinId/screenshot')
  screenshot(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string) {
    return this.pins.findScreenshot(user, pinId);
  }

  /** POST /proposals/:proposalId/decision → "olmuş" / "olmamış" */
  @Post('proposals/:proposalId/decision')
  decide(@CurrentUser() user: AuthUser, @Param('proposalId') proposalId: string, @Body() body: DecideProposalDto) {
    return this.pins.decideProposal(user, proposalId, body.decision);
  }

  /** POST /pins/:pinId/messages → balona cevap */
  @Post('pins/:pinId/messages')
  reply(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string, @Body() body: CreateMessageDto) {
    return this.pins.reply(user, pinId, body.body);
  }

  /** PATCH /pins/:pinId/status → çözüldü / yeniden aç. Müşteri yapamaz. */
  @Roles('ADMIN', 'DEVELOPER')
  @Patch('pins/:pinId/status')
  updateStatus(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string, @Body() body: UpdateStatusDto) {
    return this.pins.updateStatus(user, pinId, body);
  }

  /** POST /pins/:pinId/tasks → yorumdan iş aç. Müşteri yapamaz. */
  @Roles('ADMIN', 'DEVELOPER')
  @Post('pins/:pinId/tasks')
  createTask(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string, @Body() body: CreateTaskDto) {
    return this.pins.createTask(user, pinId, body);
  }
}
