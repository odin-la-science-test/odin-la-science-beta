import {
  BadRequestException,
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
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';

import { CurrentOrgOptional, toOrgIds } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { sendFile } from '../../common/storage/file-delivery';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateNoteDto } from './dto/create-note.dto';
import { NoteDto } from './dto/note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NoteService } from './note.service';

const NOTE_NOT_FOUND = 'Note not found';

type NoteModel = Awaited<ReturnType<NoteService['findById']>>;

@ApiTags('Notes')
@ApiBearerAuth()
@Controller('notes')
@UseGuards(JwtAuthGuard)
export class NoteController {
  constructor(private readonly noteService: NoteService) {}

  @Get()
  @ApiOperation({ summary: 'List my notes' })
  @ApiCollectionResponse(NoteDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<NoteDto>> {
    const entries = await this.noteService.findAllByOwner(BigInt(user.id), toOrgIds(org));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my notes (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(NoteDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<NoteDto>> {
    const result = await this.noteService.findPagedByOwner(
      BigInt(user.id),
      toOrgIds(org),
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search notes' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(NoteDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<NoteDto>> {
    const entries = await this.noteService.search(BigInt(user.id), toOrgIds(org), query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search notes (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(NoteDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<NoteDto>> {
    const result = await this.noteService.searchPaged(
      BigInt(user.id),
      toOrgIds(org),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/tags')
  @ApiOperation({ summary: 'Search notes by tags' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(NoteDto)
  async searchByTags(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<NoteDto>> {
    const entries = await this.noteService.searchByTags(BigInt(user.id), toOrgIds(org), query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a note by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<NoteDto> {
    const entry = await this.noteService.findById(BigInt(id), BigInt(user.id), toOrgIds(org));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Create a note' })
  @ApiResponse({ status: 201, type: NoteDto })
  async create(
    @Body() dto: CreateNoteDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<NoteDto> {
    const entry = await this.noteService.create(dto, BigInt(user.id), toOrgIds(org));
    return this.toDto(entry);
  }

  // NOTE: @Put and @Patch must live on SEPARATE handlers — stacking both
  // decorators on one method only registers the last-applied route (PATCH was
  // silently dropped → 404). Both delegate to the same service call.
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a note (PUT)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateNoteDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<NoteDto> {
    const entry = await this.noteService.update(BigInt(id), dto, BigInt(user.id), toOrgIds(org));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a note (PATCH)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async patch(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateNoteDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<NoteDto> {
    return this.update(id, dto, user, org);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/pin')
  @ApiOperation({ summary: 'Toggle pin on a note' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async togglePin(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<NoteDto> {
    const entry = await this.noteService.togglePin(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post(':id/image')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload an image for a note' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async uploadImage(
    @Param('id', IdPipe) id: number,
    @UploadedFile() data: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ): Promise<NoteDto> {
    if (!data) {
      throw new BadRequestException('No file provided');
    }
    const entry = await this.noteService.uploadImage(
      BigInt(id),
      BigInt(user.id),
      data.buffer,
      data.originalname,
      data.mimetype,
    );
    return this.toDto(entry);
  }

  @UseGuards(DenyGuestGuard)
  @Get(':id/image')
  @ApiOperation({ summary: "Download a note's image" })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Image file' })
  @ApiResponse({ status: 404, description: 'Image not found' })
  async getImage(
    @Param('id', IdPipe) id: number,
    @Res() reply: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const { stream, contentType, originalName } = await this.noteService.openImageStream(
      BigInt(id),
      BigInt(user.id),
    );
    sendFile(reply, stream, {
      filename: originalName,
      contentType,
      inline: true,
    });
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id/image')
  @ApiOperation({ summary: "Delete a note's image" })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async deleteImage(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<NoteDto> {
    const entry = await this.noteService.deleteImage(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete notes in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted notes' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.noteService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore notes in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored notes' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.noteService.batchRestore(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { restored };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a note (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<void> {
    await this.noteService.delete(BigInt(id), BigInt(user.id), toOrgIds(org));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted note' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NoteDto })
  @ApiResponse({ status: 404, description: NOTE_NOT_FOUND })
  async restore(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<NoteDto> {
    const entry = await this.noteService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: NoteModel): NoteDto {
    const dto = new NoteDto();
    dto.id = Number(entry.id);
    dto.title = entry.title;
    dto.content = entry.content;
    dto.color = entry.color;
    dto.pinned = entry.pinned;
    dto.tags = entry.tags
      ? entry.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    dto.imageUrl = entry.imageFilename ? `/api/v1/notes/${Number(entry.id)}/image` : null;
    dto.collectionId = entry.collectionId ? Number(entry.collectionId) : null;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
