import {
  BadRequestException,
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
import { MAX_PDF_DOCUMENT_BYTES } from '../../common/storage/file-policies';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { MergePdfDto } from './dto/merge-pdf.dto';
import { PdfDocumentDto } from './dto/pdf-document.dto';
import { SplitPdfDto } from './dto/split-pdf.dto';
import { UpdatePdfDocumentDto } from './dto/update-pdf-document.dto';
import { PdfToolkitService } from './pdf-toolkit.service';

type PdfDocumentModel = Awaited<ReturnType<PdfToolkitService['findById']>>;

@ApiTags('PDF Toolkit')
@ApiBearerAuth()
@Controller('pdf-documents')
// The PDF library holds owned documents — every route requires an authenticated,
// non-guest user (one class-level policy, AgDR-0154 DRY).
@UseGuards(JwtAuthGuard, DenyGuestGuard)
export class PdfToolkitController {
  constructor(private readonly service: PdfToolkitService) {}

  @Get()
  @ApiOperation({ summary: 'List my PDF documents' })
  @ApiCollectionResponse(PdfDocumentDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<PdfDocumentDto>> {
    const docs = await this.service.findAllByOwner(BigInt(user.id));
    return toCollection(docs.map((d) => this.toDto(d)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my PDF documents (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(PdfDocumentDto)
  async findPaged(
    @CurrentUser() user: AuthUser,
    @Query('page', PagePipe) page = 0,
    @Query('size', SizePipe) size = 20,
  ): Promise<Page<PdfDocumentDto>> {
    const result = await this.service.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((d) => this.toDto(d)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get PDF document metadata' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: PdfDocumentDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<PdfDocumentDto> {
    return this.toDto(await this.service.findById(BigInt(id), BigInt(user.id)));
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download a PDF document' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Binary PDF stream' })
  @ApiResponse({ status: 404, description: 'PDF document not found' })
  async download(
    @Param('id', IdPipe) id: number,
    @Res() reply: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const doc = await this.service.findById(BigInt(id), BigInt(user.id));
    const stream = await this.service.openDownloadStream(doc.storedFilename);
    sendFile(reply, stream, {
      filename: `${doc.name}.pdf`,
      contentType: 'application/pdf',
      size: doc.size,
    });
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PDF_DOCUMENT_BYTES } }))
  @ApiOperation({ summary: 'Upload a PDF into my library (multipart)' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiResponse({ status: 201, type: PdfDocumentDto })
  async upload(
    @UploadedFile() data: Express.Multer.File,
    @CurrentUser() user: AuthUser,
    @Query('name') name?: string,
  ): Promise<PdfDocumentDto> {
    if (!data) {
      throw new BadRequestException('No file provided');
    }
    if (name !== undefined && name.length > 255) {
      throw new BadRequestException('name must be at most 255 characters');
    }
    const doc = await this.service.create({
      buffer: data.buffer,
      originalFilename: data.originalname,
      mimeType: data.mimetype ?? null,
      ownerId: BigInt(user.id),
      name,
    });
    return this.toDto(doc);
  }

  @Post('merge')
  @ApiOperation({ summary: 'Merge several owned PDFs into a new document' })
  @ApiResponse({ status: 201, type: PdfDocumentDto })
  async merge(@Body() dto: MergePdfDto, @CurrentUser() user: AuthUser): Promise<PdfDocumentDto> {
    return this.toDto(await this.service.merge(dto, BigInt(user.id)));
  }

  @Post(':id/split')
  @ApiOperation({ summary: 'Split a PDF into new documents (per range, or per page)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiCollectionResponse(PdfDocumentDto)
  async split(
    @Param('id', IdPipe) id: number,
    @Body() dto: SplitPdfDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<PdfDocumentDto>> {
    const docs = await this.service.split(BigInt(id), dto, BigInt(user.id));
    return toCollection(docs.map((d) => this.toDto(d)));
  }

  @Put(':id')
  @ApiOperation({ summary: 'Rename a PDF document' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: PdfDocumentDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdatePdfDocumentDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PdfDocumentDto> {
    return this.toDto(await this.service.update(BigInt(id), dto, BigInt(user.id)));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a PDF document (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'PDF document soft-deleted' })
  @ApiResponse({ status: 404, description: 'PDF document not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.service.delete(BigInt(id), BigInt(user.id));
  }

  private toDto(doc: PdfDocumentModel): PdfDocumentDto {
    const dto = new PdfDocumentDto();
    dto.id = Number(doc.id);
    dto.name = doc.name;
    dto.size = Number(doc.size);
    dto.formattedSize = this.service.formatSize(doc.size);
    dto.pageCount = doc.pageCount;
    dto.createdAt = doc.createdAt;
    dto.updatedAt = doc.updatedAt;
    return dto;
  }
}
