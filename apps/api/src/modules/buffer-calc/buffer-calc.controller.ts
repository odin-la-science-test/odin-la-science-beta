import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { BufferCalcService } from './buffer-calc.service';
import { AvailableSolutionDto } from './dto/available-solution.dto';

@ApiTags('Buffer Calc')
@ApiBearerAuth()
@Controller('buffer-calculator')
// Guest-readable, free tier: a stateless calculator (no proprietary data, no
// produce/team/scale action) is free per AgDR-LOCAL-0028's gating rule, and buffer-calc
// is one of the AgDR-LOCAL-0007 `guestAccess:'read'` vitrine modules. JwtAuthGuard only
// — mirrors bacteriology/mycology; NO DenyGuestGuard / RequiresProTierGuard (audit #15
// resolved the frontend-guest-read vs backend-PRO-403 contradiction toward guest-read).
@UseGuards(JwtAuthGuard)
export class BufferCalcController {
  constructor(private readonly bufferCalcService: BufferCalcService) {}

  @Get('available-solutions')
  @ApiOperation({ summary: 'List available solutions' })
  @ApiCollectionResponse(AvailableSolutionDto)
  getAvailableSolutions(): Collection<AvailableSolutionDto> {
    return toCollection(this.bufferCalcService.getAvailableSolutions());
  }
}
