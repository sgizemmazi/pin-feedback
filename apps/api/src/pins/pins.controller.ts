import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreatePinDto } from './dto/create-pin.dto.js';
import { PinsService } from './pins.service.js';

@Controller()
export class PinsController {
  constructor(private readonly pins: PinsService) {}

  /** GET /projects/:projectId/pins?pageUrl=... → o sayfadaki açık balonlar */
  @Get('projects/:projectId/pins')
  list(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string, @Query('pageUrl') pageUrl?: string) {
    return this.pins.listOpen(user, projectId, pageUrl);
  }

  /** POST /projects/:projectId/pins → yeni balon + ilk mesaj */
  @Post('projects/:projectId/pins')
  create(@CurrentUser() user: AuthUser, @Param('projectId') projectId: string, @Body() body: CreatePinDto) {
    return this.pins.create(user, projectId, body);
  }

  /** POST /pins/:pinId/messages → balona cevap */
  @Post('pins/:pinId/messages')
  reply(@CurrentUser() user: AuthUser, @Param('pinId') pinId: string, @Body() body: CreateMessageDto) {
    return this.pins.reply(user, pinId, body.body);
  }
}
