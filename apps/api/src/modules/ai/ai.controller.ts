import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CurrentOrgOptional } from '../../auth/current-org.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AiService } from './ai.service';
import { CorrectionResponseDto } from './dto/correction.dto';
import { CorrectionRequestDto } from './dto/correction-request.dto';
import { ResolveResponseDto } from './dto/resolve.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';

@ApiTags('AI')
@ApiBearerAuth()
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('correct')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ standard: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Correct text (spelling and grammar)' })
  @ApiResponse({ status: 200, type: CorrectionResponseDto })
  async correct(
    @Body() dto: CorrectionRequestDto,
    @CurrentOrgOptional() organizationId: bigint | null,
  ): Promise<CorrectionResponseDto> {
    return this.aiService.correctText(dto.text, dto.language, organizationId);
  }

  @Post('resolve')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ standard: { limit: 20, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Resolve a natural-language query to a command (Cmd+K ask)',
  })
  @ApiResponse({ status: 200, type: ResolveResponseDto })
  async resolve(
    @Body() dto: ResolveRequestDto,
    @CurrentOrgOptional() organizationId: bigint | null,
  ): Promise<ResolveResponseDto> {
    return this.aiService.resolve(dto.query, dto.items, dto.language, organizationId);
  }
}
