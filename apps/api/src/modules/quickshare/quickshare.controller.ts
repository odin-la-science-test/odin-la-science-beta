import * as path from 'node:path';

import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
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
import * as archiver from 'archiver';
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
import { buildContentDisposition, sendFile } from '../../common/storage/file-delivery';
import {
  MAX_QUICKSHARE_FILE_BYTES,
  MAX_QUICKSHARE_FILES_PER_SHARE,
} from '../../common/storage/file-policies';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { Idempotent } from '../idempotency/idempotent.decorator';
import { CreateTextShareDto } from './dto/create-text-share.dto';
import { SharedFileDto, SharedItemDto } from './dto/shared-item.dto';
import { type IncomingFile, QuickShareService } from './quickshare.service';

const SHARE_NOT_FOUND = 'Share not found';

type SharedItemWithFiles = Awaited<ReturnType<QuickShareService['findById']>>;

@ApiTags('QuickShare')
@Controller('quickshare')
export class QuickShareController {
  constructor(private readonly quickShareService: QuickShareService) {}

  @Get()
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List my shares' })
  @ApiCollectionResponse(SharedItemDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<SharedItemDto>> {
    const entries = await this.quickShareService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List my shares (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(SharedItemDto)
  async findPaged(
    @CurrentUser() user: AuthUser,
    @Query('page', PagePipe) page = 0,
    @Query('size', SizePipe) size = 20,
  ): Promise<Page<SharedItemDto>> {
    const result = await this.quickShareService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('search')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search my shares' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(SharedItemDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<SharedItemDto>> {
    const entries = await this.quickShareService.search(BigInt(user.id), query.slice(0, 100));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('search/paged')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search my shares (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(SharedItemDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<SharedItemDto>> {
    const result = await this.quickShareService.searchPaged(
      BigInt(user.id),
      query.slice(0, 100),
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('d/:shareCode')
  @Throttle({ 'quickshare-public': { limit: 20, ttl: 3_600_000 } })
  @ApiOperation({
    summary: 'Access a share by code (public, no auth)',
  })
  @ApiParam({ name: 'shareCode', type: String })
  @ApiResponse({ status: 200, type: SharedItemDto })
  @ApiResponse({ status: 404, description: SHARE_NOT_FOUND })
  @ApiResponse({
    status: 400,
    description: 'Share expired or limit reached',
  })
  async findByShareCode(@Param('shareCode') shareCode: string): Promise<SharedItemDto> {
    const entry = await this.quickShareService.findByShareCode(shareCode);
    return this.toDtoPublic(entry);
  }

  @Post('d/:shareCode/view')
  @Throttle({ 'quickshare-public': { limit: 20, ttl: 3_600_000 } })
  @ApiOperation({
    summary: 'View/download a share (increments counter)',
  })
  @ApiParam({ name: 'shareCode', type: String })
  @ApiResponse({ status: 200, type: SharedItemDto })
  @ApiResponse({ status: 404, description: SHARE_NOT_FOUND })
  @ApiResponse({
    status: 400,
    description: 'Share expired or limit reached',
  })
  async viewByShareCode(
    @Param('shareCode') shareCode: string,
    @Res() reply: Response,
  ): Promise<void> {
    const entry = await this.quickShareService.viewByShareCode(shareCode);

    // For single-file shares, return the file directly
    if (entry.type === 'FILE' && entry.files.length === 1) {
      await this.serveFileFromStorage(entry.files[0]!, reply);
      return;
    }

    // For text or multi-file shares, return the masked public DTO — this is a
    // public, unauthenticated route, so it MUST mask owner identity + recipient
    // PII exactly like the sibling GET d/:shareCode (toDtoPublic), never toDto.
    reply.send(this.toDtoPublic(entry));
  }

  @Get('d/:shareCode/files/:fileId/download')
  @Throttle({ 'quickshare-public': { limit: 30, ttl: 3_600_000 } })
  @ApiOperation({
    summary: 'Download a specific file from a share (public, no auth)',
  })
  @ApiParam({ name: 'shareCode', type: String })
  @ApiParam({ name: 'fileId', type: Number })
  @ApiResponse({ status: 200, description: 'File downloaded' })
  @ApiResponse({ status: 404, description: 'Share or file not found' })
  async downloadFile(
    @Param('shareCode') shareCode: string,
    @Param('fileId', IdPipe) fileId: number,
    @Res() reply: Response,
  ): Promise<void> {
    const { file } = await this.quickShareService.findFileByShareCodeAndId(
      shareCode,
      BigInt(fileId),
    );
    await this.serveFileFromStorage(file, reply);
  }

  @Get('d/:shareCode/download-all')
  @Throttle({ 'quickshare-public': { limit: 10, ttl: 3_600_000 } })
  @ApiOperation({
    summary: 'Download all files from a share as ZIP (public, no auth)',
  })
  @ApiParam({ name: 'shareCode', type: String })
  @ApiResponse({ status: 200, description: 'ZIP archive' })
  @ApiResponse({ status: 400, description: 'Share contains no files' })
  @ApiResponse({ status: 404, description: SHARE_NOT_FOUND })
  async downloadAll(@Param('shareCode') shareCode: string, @Res() reply: Response): Promise<void> {
    const entry = await this.quickShareService.viewByShareCode(shareCode);

    // AgDR-0079 / RFC 9457: this check runs BEFORE any streaming (no headers
    // committed), so throw and let the GlobalExceptionFilter emit Problem Details
    // instead of an ad-hoc `{ message }` body that bypasses the filter.
    if (entry.type !== 'FILE' || entry.files.length === 0) {
      throw new BadRequestException('This share contains no files');
    }

    if (entry.files.length === 1) {
      await this.serveFileFromStorage(entry.files[0]!, reply);
      return;
    }

    const zipBase = entry.title ?? `quickshare-${shareCode}`;
    reply.header('Content-Type', 'application/zip');
    reply.header('Content-Disposition', buildContentDisposition(`${zipBase}.zip`));
    await this.streamZip(entry.files, reply);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a share by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SharedItemDto })
  @ApiResponse({ status: 404, description: SHARE_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<SharedItemDto> {
    const entry = await this.quickShareService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @Post('text')
  @Idempotent()
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a text share' })
  @ApiResponse({ status: 201, type: SharedItemDto })
  async createTextShare(
    @Body() dto: CreateTextShareDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SharedItemDto> {
    const entry = await this.quickShareService.createTextShare(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @Post('file')
  @Idempotent()
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @UseInterceptors(
    AnyFilesInterceptor({
      limits: {
        fileSize: MAX_QUICKSHARE_FILE_BYTES,
        files: MAX_QUICKSHARE_FILES_PER_SHARE,
      },
    }),
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a file share (multipart)' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, type: SharedItemDto })
  async createFileShare(
    @UploadedFiles() uploadedFiles: Express.Multer.File[] | undefined,
    @Body() body: Record<string, unknown> | undefined,
    @CurrentUser() user: AuthUser,
  ): Promise<SharedItemDto> {
    // #732: on a non-multipart / empty request, AnyFilesInterceptor leaves
    // `uploadedFiles` undefined (not []), so `parseMultipartFileShare` previously
    // hit `undefined.map(...)` → TypeError → HTTP 500 before any storage call.
    // Normalise to a 400 at the boundary instead.
    if (!Array.isArray(uploadedFiles) || uploadedFiles.length === 0) {
      throw new BadRequestException(['file: at least one file is required']);
    }

    const { incomingFiles, title, maxDownloads, expiresAt, recipientEmail } =
      this.parseMultipartFileShare(uploadedFiles, body ?? {});

    if (incomingFiles.length === 0) {
      throw new BadRequestException(['file: at least one file is required']);
    }

    const entry = await this.quickShareService.createFileShare(
      BigInt(user.id),
      title,
      maxDownloads,
      expiresAt,
      recipientEmail,
      incomingFiles,
    );
    return this.toDto(entry);
  }

  private parseMultipartFileShare(
    uploadedFiles: Express.Multer.File[],
    body: Record<string, unknown>,
  ): {
    incomingFiles: IncomingFile[];
    title: string | undefined;
    maxDownloads: number | undefined;
    expiresAt: string | undefined;
    recipientEmail: string | undefined;
  } {
    // Validation (MIME + extension + size + count) is enforced centrally in
    // QuickShareService.createFileShare via QUICKSHARE_FILE_POLICY.
    const incomingFiles: IncomingFile[] = uploadedFiles.map((file) => ({
      buffer: file.buffer,
      originalFilename: file.originalname,
      contentType: file.mimetype,
    }));

    const readField = (key: string): string | undefined => {
      const raw = body[key];
      if (typeof raw === 'string' && raw.length > 0) return raw;
      if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0];
      return undefined;
    };

    const title = readField('title');
    const maxDownloadsRaw = readField('maxDownloads');
    const maxDownloads = maxDownloadsRaw ? Number.parseInt(maxDownloadsRaw, 10) : undefined;
    const expiresAt = readField('expiresAt');
    const recipientEmail = readField('recipientEmail');

    return { incomingFiles, title, maxDownloads, expiresAt, recipientEmail };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a share (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: SHARE_NOT_FOUND })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.quickShareService.delete(BigInt(id), BigInt(user.id));
  }

  private async serveFileFromStorage(
    file: {
      storedFilename: string;
      contentType: string | null;
      originalFilename: string;
    },
    reply: Response,
  ): Promise<void> {
    try {
      const stream = await this.quickShareService.openFileStream(file.storedFilename);
      sendFile(reply, stream, {
        filename: file.originalFilename,
        contentType: file.contentType,
      });
    } catch (err) {
      if (err instanceof NotFoundException) {
        reply.status(404).send({ message: 'File not found in storage' });
        return;
      }
      throw err;
    }
  }

  /**
   * Streams a multi-file ZIP straight to the response — each object is piped
   * into the archive as it is read, so the whole archive is never buffered in
   * the Node heap (the previous in-memory build was an OOM surface on this
   * public, unauthenticated endpoint).
   */
  private async streamZip(
    files: { storedFilename: string; originalFilename: string }[],
    reply: Response,
  ): Promise<void> {
    const archive = archiver.create('zip', { zlib: { level: 6 } });
    archive.on('error', () => {
      if (!reply.headersSent) reply.status(500);
      reply.destroy();
    });
    archive.pipe(reply);

    for (const file of files) {
      try {
        const stream = await this.quickShareService.openFileStream(file.storedFilename);
        // path.basename sanitizes path separators in the ZIP entry name
        archive.append(stream, {
          name: path.basename(file.originalFilename),
        });
      } catch {
        // Missing object — skip it without failing the whole archive.
      }
    }

    await archive.finalize();
  }

  private toDtoPublic(entry: SharedItemWithFiles): SharedItemDto {
    const dto = this.toDto(entry);
    dto.ownerId = 0; // masque ownerId sur endpoint public
    dto.recipientEmail = null; // masque recipientEmail sur endpoint public
    return dto;
  }

  private toDto(entry: SharedItemWithFiles): SharedItemDto {
    const dto = new SharedItemDto();
    dto.id = Number(entry.id);
    dto.shareCode = entry.shareCode;
    dto.title = entry.title;
    dto.type = entry.type;
    dto.textContent = entry.textContent;
    dto.downloadCount = entry.downloadCount;
    dto.maxDownloads = entry.maxDownloads;
    dto.expiresAt = entry.expiresAt;
    dto.recipientEmail = entry.recipientEmail;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    dto.expired = entry.expiresAt != null && entry.expiresAt.getTime() < Date.now();
    dto.downloadLimitReached =
      entry.maxDownloads != null && entry.downloadCount >= entry.maxDownloads;
    dto.files = entry.files.map((f) => {
      const fileDto = new SharedFileDto();
      fileDto.id = Number(f.id);
      fileDto.originalFilename = f.originalFilename;
      fileDto.contentType = f.contentType;
      fileDto.fileSize = f.fileSize ? Number(f.fileSize) : null;
      return fileDto;
    });
    return dto;
  }
}
