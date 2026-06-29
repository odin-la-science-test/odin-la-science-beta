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
import { sendFile } from '../../common/storage/file-delivery';
import { MAX_GENERIC_FILE_BYTES } from '../../common/storage/file-policies';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { StorageStatsDto } from './dto/storage-stats.dto';
import { StoredFileDto } from './dto/stored-file.dto';
import { UpdateFileDto } from './dto/update-file.dto';
import { FileStorageService } from './file-storage.service';

type StoredFileModel = Awaited<ReturnType<FileStorageService['findById']>>;

@ApiTags('Files')
@ApiBearerAuth()
@Controller('files')
// Every /files route requires an authenticated, non-guest user — one class-level
// policy instead of repeating the guard stanza per route (AgDR-0154 DRY).
@UseGuards(JwtAuthGuard, DenyGuestGuard)
export class FileStorageController {
  constructor(private readonly fileStorageService: FileStorageService) {}

  @Get()
  @ApiOperation({ summary: 'List my files' })
  @ApiQuery({ name: 'path', required: false, type: String })
  @ApiCollectionResponse(StoredFileDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @Query('path') pathFilter?: string,
  ): Promise<Collection<StoredFileDto>> {
    const files = await this.fileStorageService.findAllByOwner(BigInt(user.id), pathFilter);
    return toCollection(files.map((f) => this.toDto(f)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my files (paginated)' })
  @ApiQuery({ name: 'path', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(StoredFileDto)
  async findPaged(
    @CurrentUser() user: AuthUser,
    @Query('path') pathFilter?: string,
    @Query('page', PagePipe) page = 0,
    @Query('size', SizePipe) size = 20,
  ): Promise<Page<StoredFileDto>> {
    const result = await this.fileStorageService.findPagedByOwner(
      BigInt(user.id),
      page,
      size,
      pathFilter,
    );
    return toPage(
      result.content.map((f) => this.toDto(f)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search files' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(StoredFileDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<StoredFileDto>> {
    const files = await this.fileStorageService.search(BigInt(user.id), query);
    return toCollection(files.map((f) => this.toDto(f)));
  }

  @Get('storage-stats')
  @ApiOperation({
    summary: 'Get storage stats (used space / quota)',
  })
  @ApiResponse({ status: 200, type: StorageStatsDto })
  async getStorageStats(@CurrentUser() user: AuthUser): Promise<StorageStatsDto> {
    return this.fileStorageService.getStorageStats(BigInt(user.id));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get file metadata' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StoredFileDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<StoredFileDto> {
    const file = await this.fileStorageService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(file);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download file content' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Binary file content stream',
  })
  @ApiResponse({ status: 404, description: 'File not found' })
  async download(
    @Param('id', IdPipe) id: number,
    @Res() reply: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const file = await this.fileStorageService.findById(BigInt(id), BigInt(user.id));
    const stream = await this.fileStorageService.openDownloadStream(file.storedFilename);
    sendFile(reply, stream, {
      filename: file.originalFilename,
      contentType: file.mimeType,
      size: file.size,
    });
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_GENERIC_FILE_BYTES } }))
  @ApiOperation({ summary: 'Upload a file (multipart)' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'path', required: false, type: String })
  @ApiResponse({ status: 201, type: StoredFileDto })
  async upload(
    @UploadedFile() data: Express.Multer.File,
    @CurrentUser() user: AuthUser,
    @Query('name') name?: string,
    @Query('path') pathQuery?: string,
  ): Promise<StoredFileDto> {
    if (!data) {
      throw new BadRequestException('No file provided');
    }
    if (name !== undefined && name.length > 255) {
      throw new BadRequestException('name must be at most 255 characters');
    }
    if (pathQuery !== undefined && pathQuery.length > 500) {
      throw new BadRequestException('path must be at most 500 characters');
    }
    const file = await this.fileStorageService.create(
      data.buffer,
      data.originalname,
      data.mimetype ?? null,
      BigInt(user.id),
      name,
      pathQuery,
    );
    return this.toDto(file);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update file metadata' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StoredFileDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateFileDto,
    @CurrentUser() user: AuthUser,
  ): Promise<StoredFileDto> {
    const file = await this.fileStorageService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(file);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a file (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'File soft-deleted' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.fileStorageService.delete(BigInt(id), BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted file' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StoredFileDto })
  @ApiResponse({ status: 404, description: 'File not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<StoredFileDto> {
    const file = await this.fileStorageService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(file);
  }

  private toDto(file: StoredFileModel): StoredFileDto {
    const dto = new StoredFileDto();
    dto.id = Number(file.id);
    dto.name = file.name;
    dto.originalFilename = file.originalFilename;
    dto.path = file.path;
    dto.size = Number(file.size);
    dto.formattedSize = this.fileStorageService.formatSize(file.size);
    dto.mimeType = file.mimeType;
    dto.description = file.description;
    dto.createdAt = file.createdAt;
    dto.updatedAt = file.updatedAt;
    return dto;
  }
}
