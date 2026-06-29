import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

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
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateReferenceCollectionDto } from './dto/create-reference-collection.dto';
import { ReferenceDto } from './dto/reference.dto';
import { ReferenceCollectionDto } from './dto/reference-collection.dto';
import { ReferenceService } from './reference.service';

@ApiTags('Reference Collections')
@ApiBearerAuth()
@Controller('reference-collections')
@UseGuards(JwtAuthGuard)
export class ReferenceCollectionsController {
  constructor(private readonly referenceService: ReferenceService) {}

  @Get()
  @ApiOperation({ summary: 'List my collections' })
  @ApiCollectionResponse(ReferenceCollectionDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<ReferenceCollectionDto>> {
    const cols = await this.referenceService.findAllCollections(BigInt(user.id));
    return toCollection(cols.map((c) => this.toDto(c)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search collections' })
  @ApiQuery({ name: 'query', type: String })
  @ApiCollectionResponse(ReferenceCollectionDto)
  async search(
    @CurrentUser() user: AuthUser,
    @Query('query', RequiredQueryPipe) query = '',
  ): Promise<Collection<ReferenceCollectionDto>> {
    const cols = await this.referenceService.searchCollections(BigInt(user.id), query);
    return toCollection(cols.map((c) => this.toDto(c)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a collection by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReferenceCollectionDto })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ReferenceCollectionDto> {
    const col = await this.referenceService.findCollectionById(BigInt(id), BigInt(user.id));
    return this.toDto(col);
  }

  @Post()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Create a collection' })
  @ApiResponse({ status: 201, type: ReferenceCollectionDto })
  async create(
    @Body() dto: CreateReferenceCollectionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReferenceCollectionDto> {
    const col = await this.referenceService.createCollection(dto, BigInt(user.id));
    return this.toDto(col);
  }

  @Put(':id')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReferenceCollectionDto })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: CreateReferenceCollectionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReferenceCollectionDto> {
    const col = await this.referenceService.updateCollection(BigInt(id), dto, BigInt(user.id));
    return this.toDto(col);
  }

  @Delete(':id')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.referenceService.deleteCollection(BigInt(id), BigInt(user.id));
  }

  @Get(':id/items')
  @ApiOperation({ summary: 'List the references in a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiCollectionResponse(ReferenceDto)
  async getItems(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ReferenceDto>> {
    const refs = await this.referenceService.getCollectionItems(BigInt(id), BigInt(user.id));
    return toCollection(refs.map((r) => ReferenceDto.from(r)));
  }

  @Post(':id/items/:referenceId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a reference to a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'referenceId', type: Number })
  @ApiResponse({ status: 201, description: 'Added' })
  async addItem(
    @Param('id', IdPipe) id: number,
    @Param('referenceId', IdPipe) referenceId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.referenceService.addItemToCollection(
      BigInt(id),
      BigInt(referenceId),
      BigInt(user.id),
    );
  }

  @Delete(':id/items/:referenceId')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a reference from a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'referenceId', type: Number })
  @ApiResponse({ status: 204, description: 'Removed' })
  async removeItem(
    @Param('id', IdPipe) id: number,
    @Param('referenceId', IdPipe) referenceId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.referenceService.removeItemFromCollectionByReferenceId(
      BigInt(id),
      BigInt(referenceId),
      BigInt(user.id),
    );
  }

  private toDto(col: {
    id: bigint;
    name: string;
    ownerId: bigint;
    _count: { items: number };
  }): ReferenceCollectionDto {
    const dto = new ReferenceCollectionDto();
    dto.id = Number(col.id);
    dto.name = col.name;
    dto.itemCount = col._count.items;
    dto.ownerId = Number(col.ownerId);
    return dto;
  }
}
