import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/current-user.decorator';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { ActivityService } from './activity.service';
import { ActivityDto } from './dto/activity.dto';

// Derive the row type from the service (controllers must not import @prisma/client
// directly — dependency-cruiser `no-controller-to-prisma`).
type ActivityRow = Awaited<ReturnType<ActivityService['findForEntity']>>[number];

@ApiTags('Activity')
@ApiBearerAuth()
@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  @ApiOperation({
    summary: 'Activity (audit trail) of an entity — AgDR-LOCAL-0032',
  })
  @ApiQuery({ name: 'entityType', required: true, type: String })
  @ApiQuery({ name: 'entityId', required: true, type: String })
  @ApiCollectionResponse(ActivityDto)
  async findForEntity(
    @Query('entityType', RequiredQueryPipe) entityType: string,
    @Query('entityId', RequiredQueryPipe) entityId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ActivityDto>> {
    const rows = await this.activityService.findForEntity(entityType, entityId, BigInt(user.id));
    return toCollection(rows.map((r) => this.toDto(r)));
  }

  private toDto(row: ActivityRow): ActivityDto {
    const dto = new ActivityDto();
    dto.id = Number(row.id);
    dto.action = row.action;
    dto.entityType = row.targetType;
    dto.entityId = row.targetId;
    dto.actorId = row.actorId === null ? null : Number(row.actorId);
    dto.occurredAt = row.occurredAt;
    return dto;
  }
}
