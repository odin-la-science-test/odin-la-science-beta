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
  Res,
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
import type { Response } from 'express';

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { CreateSupplierContactDto } from './dto/create-supplier-contact.dto';
import { SupplierDto } from './dto/supplier.dto';
import { SupplierContactDto } from './dto/supplier-contact.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { SupplierService } from './supplier.service';

type SupplierModel = Awaited<ReturnType<SupplierService['findById']>>;
type SupplierContactModel = Awaited<ReturnType<SupplierService['createContact']>>;

@ApiTags('Suppliers')
@ApiBearerAuth()
@Controller('suppliers')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class SupplierController {
  constructor(private readonly supplierService: SupplierService) {}

  // ──────────────── Supplier CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my suppliers' })
  @ApiCollectionResponse(SupplierDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<SupplierDto>> {
    const suppliers = await this.supplierService.findAll(organizationId, BigInt(user.id));
    return toCollection(suppliers.map((s) => this.toSupplierDto(s)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my suppliers (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(SupplierDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<SupplierDto>> {
    const result = await this.supplierService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(
      result.content.map((s) => this.toSupplierDto(s)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search suppliers' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(SupplierDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<SupplierDto>> {
    const suppliers = await this.supplierService.search(organizationId, BigInt(user.id), query);
    return toCollection(suppliers.map((s) => this.toSupplierDto(s)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search suppliers (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(SupplierDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<SupplierDto>> {
    const result = await this.supplierService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((s) => this.toSupplierDto(s)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export suppliers as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.supplierService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="suppliers-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a supplier by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SupplierDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<SupplierDto> {
    const supplier = await this.supplierService.findById(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toSupplierDto(supplier);
  }

  @Post()
  @ApiOperation({ summary: 'Create a supplier' })
  @ApiResponse({ status: 201, type: SupplierDto })
  async create(
    @Body() dto: CreateSupplierDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<SupplierDto> {
    const supplier = await this.supplierService.create(dto, organizationId, BigInt(user.id));
    return this.toSupplierDto(supplier);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a supplier' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SupplierDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateSupplierDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<SupplierDto> {
    const supplier = await this.supplierService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toSupplierDto(supplier);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete suppliers in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted suppliers' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.supplierService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore suppliers in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored suppliers' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.supplierService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a supplier (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.supplierService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted supplier' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SupplierDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<SupplierDto> {
    const supplier = await this.supplierService.restore(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toSupplierDto(supplier);
  }

  // ──────────────── SupplierContact (nested) ────────────────

  @Get(':supplierId/contacts')
  @ApiOperation({ summary: 'List contacts of a supplier' })
  @ApiParam({ name: 'supplierId', type: Number })
  @ApiCollectionResponse(SupplierContactDto)
  async findAllContacts(
    @Param('supplierId', IdPipe) supplierId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<SupplierContactDto>> {
    const contacts = await this.supplierService.findAllContacts(BigInt(supplierId), organizationId);
    return toCollection(contacts.map((c) => this.toContactDto(c)));
  }

  @Post(':supplierId/contacts')
  @ApiOperation({ summary: 'Create a contact for a supplier' })
  @ApiParam({ name: 'supplierId', type: Number })
  @ApiResponse({ status: 201, type: SupplierContactDto })
  async createContact(
    @Param('supplierId', IdPipe) supplierId: number,
    @Body() dto: CreateSupplierContactDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<SupplierContactDto> {
    const contact = await this.supplierService.createContact(
      BigInt(supplierId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toContactDto(contact);
  }

  @Delete(':supplierId/contacts/:contactId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a contact (hard delete)' })
  @ApiParam({ name: 'supplierId', type: Number })
  @ApiParam({ name: 'contactId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteContact(
    @Param('supplierId', IdPipe) supplierId: number,
    @Param('contactId', IdPipe) contactId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    await this.supplierService.deleteContact(BigInt(supplierId), BigInt(contactId), organizationId);
  }

  // ──────────────── Mappers ────────────────

  private toSupplierDto(supplier: SupplierModel): SupplierDto {
    const dto = new SupplierDto();
    dto.id = Number(supplier.id);
    dto.name = supplier.name;
    dto.siret = supplier.siret;
    dto.website = supplier.website;
    dto.address = supplier.address;
    dto.phone = supplier.phone;
    dto.email = supplier.email;
    dto.paymentTerms = supplier.paymentTerms;
    dto.deliveryDelay = supplier.deliveryDelay;
    dto.notes = supplier.notes;
    dto.collectionId = supplier.collectionId ? Number(supplier.collectionId) : null;
    dto.organizationId = Number(supplier.organizationId);
    dto.createdById = supplier.createdById ? Number(supplier.createdById) : null;
    dto.deletedAt = supplier.deletedAt;
    dto.createdAt = supplier.createdAt;
    dto.updatedAt = supplier.updatedAt;
    return dto;
  }

  private toContactDto(contact: SupplierContactModel): SupplierContactDto {
    const dto = new SupplierContactDto();
    dto.id = Number(contact.id);
    dto.supplierId = Number(contact.supplierId);
    dto.name = contact.name;
    dto.email = contact.email;
    dto.phone = contact.phone;
    dto.role = contact.role;
    dto.organizationId = Number(contact.organizationId);
    dto.createdById = contact.createdById ? Number(contact.createdById) : null;
    dto.createdAt = contact.createdAt;
    dto.updatedAt = contact.updatedAt;
    return dto;
  }
}
