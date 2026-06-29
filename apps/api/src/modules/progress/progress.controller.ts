import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { toNumberRecord, toStringArray } from '../../common/type-guards';
import { ProgressDto } from './dto/progress.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { ProgressService } from './progress.service';

type UserProgressModel = Awaited<ReturnType<ProgressService['get']>>;

@ApiTags('Progress')
@ApiBearerAuth()
@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Get user progress' })
  @ApiResponse({ status: 200, type: ProgressDto })
  async get(@CurrentUser() user: AuthUser): Promise<ProgressDto> {
    const progress = await this.progressService.get(BigInt(user.id));
    return this.toDto(progress);
  }

  @Put()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update user progress' })
  @ApiResponse({ status: 200, type: ProgressDto })
  async update(
    @Body() dto: UpdateProgressDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProgressDto> {
    const progress = await this.progressService.update(dto, BigInt(user.id));
    return this.toDto(progress);
  }

  private toDto(p: UserProgressModel): ProgressDto {
    const dto = new ProgressDto();
    dto.streak = p.streak;
    dto.lastVisitDate = p.lastVisitDate ? p.lastVisitDate.toISOString() : null;
    dto.entitiesCreated = p.entitiesCreated;
    dto.identificationsRun = p.identificationsRun;
    dto.entitiesByModule = toNumberRecord(p.entitiesByModule);
    dto.modulesVisited = toStringArray(p.modulesVisited);
    dto.unlockedBadges = toStringArray(p.unlockedBadges);
    return dto;
  }
}
