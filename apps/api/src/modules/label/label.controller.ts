import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { IdPipe } from '../../common/validation/parse-bounded-int.pipe';
import { CreateLabelDto } from './dto/create-label.dto';
import { LabelDto, toLabelDto } from './dto/label.dto';
import { LabelService } from './label.service';

@ApiTags('Labels')
@ApiBearerAuth()
@Controller('labels')
@UseGuards(JwtAuthGuard)
export class LabelController {
  constructor(private readonly labelService: LabelService) {}

  @Get(':module/:category')
  @ApiOperation({
    summary: 'List system + user labels for a module/category',
  })
  @ApiParam({ name: 'module', type: String })
  @ApiParam({ name: 'category', type: String })
  @ApiCollectionResponse(LabelDto)
  async getLabels(
    @Param('module') module: string,
    @Param('category') category: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<LabelDto>> {
    const labels = await this.labelService.getLabels(module, category, BigInt(user.id));
    return toCollection(labels.map(toLabelDto));
  }

  @Post(':module/:category')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Create a user label' })
  @ApiParam({ name: 'module', type: String })
  @ApiParam({ name: 'category', type: String })
  @ApiResponse({ status: 201, type: LabelDto })
  async createLabel(
    @Param('module') module: string,
    @Param('category') category: string,
    @Body() dto: CreateLabelDto,
    @CurrentUser() user: AuthUser,
  ): Promise<LabelDto> {
    const label = await this.labelService.createLabel(module, category, BigInt(user.id), dto);
    return toLabelDto(label);
  }

  @Delete(':id')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a user label' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Access denied or system label' })
  @ApiResponse({ status: 404, description: 'Label not found' })
  async deleteLabel(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.labelService.deleteLabel(BigInt(id), BigInt(user.id));
  }
}
