import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { PresenceDto } from './dto/presence.dto';
import { PresenceService } from './presence.service';

type UserPresenceModel = Awaited<ReturnType<PresenceService['getConnected']>>[number];

@ApiTags('Presence')
@ApiBearerAuth()
@Controller('presence')
@UseGuards(JwtAuthGuard)
export class PresenceController {
  constructor(private readonly presenceService: PresenceService) {}

  @Get('connected')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({
    summary: 'Users connected in the last 5 minutes',
  })
  @ApiCollectionResponse(PresenceDto)
  async getConnected(@CurrentUser() _user: AuthUser): Promise<Collection<PresenceDto>> {
    const items = await this.presenceService.getConnected();
    return toCollection(items.map((p) => this.toDto(p)));
  }

  private toDto(p: UserPresenceModel): PresenceDto {
    const dto = new PresenceDto();
    dto.userId = Number(p.userId);
    dto.lastSeen = p.lastSeen;
    return dto;
  }
}
