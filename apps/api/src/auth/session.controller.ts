import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { ApiCollectionResponse, type Collection, toCollection } from '../common/dto/collection.dto';
import { PrismaService } from '../prisma/prisma.service';
import { DenyGuestGuard } from './deny-guest.guard';
import { SessionDto } from './dto/session.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Sessions')
@ApiBearerAuth()
@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List active sessions' })
  @ApiCollectionResponse(SessionDto)
  async list(@Req() req: Request): Promise<Collection<SessionDto>> {
    const user = req.user!;
    if (user.isGuest || user.id == null) {
      throw new ForbiddenException('Not available in guest mode');
    }
    const sessions = await this.prisma.userSession.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    return toCollection(sessions.map((s) => SessionDto.from(s, user.sessionId)));
  }

  @Delete(':sessionId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke a specific session' })
  async revoke(@Param('sessionId') sessionId: string, @Req() req: Request): Promise<void> {
    const user = req.user!;
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    if (session.userId !== user.id) {
      throw new ForbiddenException('This session does not belong to you');
    }
    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  @Delete()
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke all other sessions' })
  async revokeOthers(@Req() req: Request): Promise<void> {
    const user = req.user!;
    if (user.id == null) {
      throw new ForbiddenException('Not available');
    }
    await this.prisma.userSession.updateMany({
      where: {
        userId: user.id,
        id: { not: user.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}
