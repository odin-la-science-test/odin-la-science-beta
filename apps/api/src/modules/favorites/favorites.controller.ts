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
import { ParseEntityTypePipe } from '../module-access/entity-vocabulary';
import { AddFavoriteDto } from './dto/add-favorite.dto';
import { FavoriteDto } from './dto/favorite.dto';
import { FavoritesService } from './favorites.service';

@ApiTags('Favorites')
@ApiBearerAuth()
@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'List my favorites' })
  @ApiCollectionResponse(FavoriteDto)
  async getAll(@CurrentUser() user: AuthUser): Promise<Collection<FavoriteDto>> {
    const items = await this.favoritesService.findAll(BigInt(user.id));
    return toCollection(items.map((f) => this.toDto(f)));
  }

  @Post()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Add a favorite' })
  @ApiResponse({ status: 201, type: FavoriteDto })
  @ApiResponse({ status: 409, description: 'Favorite already exists' })
  async add(@Body() dto: AddFavoriteDto, @CurrentUser() user: AuthUser): Promise<FavoriteDto> {
    const item = await this.favoritesService.add(dto, BigInt(user.id));
    return this.toDto(item);
  }

  @Delete(':entityType/:entityId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a favorite' })
  @ApiParam({ name: 'entityType', type: String })
  @ApiParam({ name: 'entityId', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Favorite not found' })
  async remove(
    @Param('entityType', ParseEntityTypePipe) entityType: string,
    @Param('entityId', IdPipe) entityId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.favoritesService.remove(entityType, entityId, BigInt(user.id));
  }

  private toDto(f: {
    id: bigint;
    entityType: string;
    entityId: bigint;
    createdAt: Date;
  }): FavoriteDto {
    const dto = new FavoriteDto();
    dto.id = Number(f.id);
    dto.entityType = f.entityType;
    dto.entityId = Number(f.entityId);
    dto.createdAt = f.createdAt;
    return dto;
  }
}
