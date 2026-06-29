import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TurnCredentialsDto } from './dto/turn-credentials.dto';
import { TurnCredentialsService } from './turn-credentials.service';

/**
 * Mints ephemeral TURN credentials bound to the authenticated caller, for the
 * WebRTC mesh to relay through self-hosted coturn when STUN fails (symmetric NAT
 * — AgDR-LOCAL-0014 trip-wire a). Auth-gated (JWT + non-guest) so anonymous
 * clients cannot harvest relay credentials.
 */
@ApiTags('VideoCall')
@ApiBearerAuth()
@Controller('turn-credentials')
@UseGuards(JwtAuthGuard, DenyGuestGuard)
export class TurnCredentialsController {
  constructor(private readonly turnCredentials: TurnCredentialsService) {}

  @Get()
  @ApiOperation({
    summary: 'Ephemeral TURN credentials for the WebRTC relay (coturn REST scheme)',
  })
  @ApiOkResponse({ type: TurnCredentialsDto })
  getTurnCredentials(@CurrentUser() user: AuthUser): TurnCredentialsDto {
    return this.turnCredentials.mintFor(user.id);
  }
}
