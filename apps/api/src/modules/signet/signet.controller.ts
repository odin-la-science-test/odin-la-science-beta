import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateSignetDto, CreateSignetItemDto, UpdateSignetDto } from './dto/create-signet.dto';
import { SignetDto, SignetItemDto } from './dto/signet.dto';
import { SignetService } from './signet.service';

type SignetModel = Awaited<ReturnType<SignetService['findById']>>;
type SignetItemModel = Awaited<ReturnType<SignetService['addItem']>>;

@ApiTags('Signets')
@ApiBearerAuth()
@Controller('signets')
@UseGuards(JwtAuthGuard)
export class SignetController {
  constructor(private readonly signetService: SignetService) {}

  @Get()
  @ApiOperation({ summary: 'List my signets' })
  @ApiCollectionResponse(SignetDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<SignetDto>> {
    const entries = await this.signetService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my signets (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(SignetDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<SignetDto>> {
    const result = await this.signetService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Search signets' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(SignetDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<SignetDto>> {
    const entries = await this.signetService.search(BigInt(user.id), query ?? '');
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a signet by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SignetDto })
  @ApiResponse({ status: 404, description: 'Signet not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<SignetDto> {
    const entry = await this.signetService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create a signet' })
  @ApiResponse({ status: 201, type: SignetDto })
  async create(@Body() dto: CreateSignetDto, @CurrentUser() user: AuthUser): Promise<SignetDto> {
    const entry = await this.signetService.create(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a signet' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SignetDto })
  @ApiResponse({ status: 404, description: 'Signet not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateSignetDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SignetDto> {
    const entry = await this.signetService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a signet (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Signet not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.signetService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a signet' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SignetDto })
  @ApiResponse({ status: 404, description: 'Signet not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<SignetDto> {
    const entry = await this.signetService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  // ── Items ────────────────────────────────────

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post(':signetId/items')
  @ApiOperation({ summary: 'Add an item to a signet' })
  @ApiParam({ name: 'signetId', type: Number })
  @ApiResponse({ status: 201, type: SignetItemDto })
  async addItem(
    @Param('signetId', IdPipe) signetId: number,
    @Body() dto: CreateSignetItemDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SignetItemDto> {
    const item = await this.signetService.addItem(BigInt(signetId), dto, BigInt(user.id));
    return this.toItemDto(item);
  }

  @Get(':signetId/items')
  @ApiOperation({ summary: 'List items of a signet' })
  @ApiParam({ name: 'signetId', type: Number })
  @ApiCollectionResponse(SignetItemDto)
  async findItems(
    @Param('signetId', IdPipe) signetId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<SignetItemDto>> {
    const items = await this.signetService.findItems(BigInt(signetId), BigInt(user.id));
    return toCollection(items.map((i) => this.toItemDto(i)));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':signetId/items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove an item from a signet' })
  @ApiParam({ name: 'signetId', type: Number })
  @ApiParam({ name: 'itemId', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async removeItem(
    @Param('signetId', IdPipe) signetId: number,
    @Param('itemId', IdPipe) itemId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.signetService.removeItem(BigInt(signetId), BigInt(itemId), BigInt(user.id));
  }

  private toDto(entry: SignetModel): SignetDto {
    const dto = new SignetDto();
    dto.id = Number(entry.id);
    dto.name = entry.name;
    dto.description = entry.description;
    dto.items = entry.items.map((i) => this.toItemDto(i));
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }

  private toItemDto(item: SignetItemModel): SignetItemDto {
    const dto = new SignetItemDto();
    dto.id = Number(item.id);
    dto.signetId = Number(item.signetId);
    dto.entityType = item.entityType;
    dto.entityId = Number(item.entityId);
    dto.addedAt = item.addedAt;
    return dto;
  }
}
