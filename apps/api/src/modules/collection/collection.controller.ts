import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequiresProForTeamSharingGuard } from '../../auth/requires-pro-for-team-sharing.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { CollectionService } from './collection.service';
import { AddMemberDto } from './dto/add-member.dto';
import { CollectionDto, CollectionMemberDto } from './dto/collection.dto';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';

@ApiTags('Collections')
@ApiBearerAuth()
@Controller('collections')
@UseGuards(JwtAuthGuard)
export class CollectionController {
  constructor(private readonly collectionService: CollectionService) {}

  @Get()
  @ApiOperation({ summary: 'List collections accessible to my lab' })
  @ApiQuery({ name: 'moduleId', required: false, type: String })
  @ApiCollectionResponse(CollectionDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
    @Query('moduleId') moduleId?: string,
  ): Promise<Collection<CollectionDto>> {
    const entries = await this.collectionService.findAccessible(
      BigInt(user.id),
      organizationId,
      moduleId,
    );
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List accessible collections (paginated)' })
  @ApiQuery({ name: 'moduleId', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CollectionDto)
  async findPaged(
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
    @Query('moduleId') moduleId?: string,
    @Query('page', PagePipe) page = 0,
    @Query('size', SizePipe) size = 20,
  ): Promise<Page<CollectionDto>> {
    const result = await this.collectionService.findPagedAccessible(
      BigInt(user.id),
      organizationId,
      page,
      size,
      moduleId,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('default')
  // Creates the default collection on first call — a write side effect, so it
  // must be denied to GUEST like every other write (DenyGuestGuard); the
  // moduleId is bounded to the catalogue in the service.
  @UseGuards(DenyGuestGuard)
  @ApiOperation({
    summary: 'Get or create the default collection for a module',
  })
  @ApiQuery({ name: 'moduleId', required: true, type: String })
  @ApiResponse({ status: 200, type: CollectionDto })
  async getOrCreateDefault(
    @Query('moduleId') moduleId: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionDto> {
    const entry = await this.collectionService.getOrCreateDefault(
      moduleId,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a collection by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CollectionDto })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionDto> {
    const canView = await this.collectionService.canView(
      BigInt(id),
      BigInt(user.id),
      organizationId,
    );
    if (!canView) {
      throw new ForbiddenException('Access to this collection is forbidden');
    }
    // canView checked above — intentional unscoped call (members/TEAM)
    const entry = await this.collectionService.findByIdUnscoped(BigInt(id));
    return this.toDto(entry);
  }

  // Creating PRIVATE/PUBLIC collections is free; turning one into a TEAM
  // collaboration surface (TEAM visibility / COLLABORATORS|TEAM edit policy) is
  // PRO — AgDR-LOCAL-0028 action-axis gate, enforced by the team-sharing guard.
  @UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProForTeamSharingGuard)
  @Post()
  @ApiOperation({ summary: 'Create a collection' })
  @ApiResponse({ status: 201, type: CollectionDto })
  async create(
    @Body() dto: CreateCollectionDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionDto> {
    const entry = await this.collectionService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  // Same gate as create: widening an existing collection to TEAM sharing is PRO
  // (AgDR-LOCAL-0028); name/PRIVATE/PUBLIC edits stay free.
  @UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProForTeamSharingGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CollectionDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateCollectionDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionDto> {
    const entry = await this.collectionService.update(
      BigInt(id),
      dto,
      BigInt(user.id),
      organizationId,
    );
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a collection (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.collectionService.delete(BigInt(id), BigInt(user.id));
  }

  // Fork / "Duplicate" = producing your own asset → PRO (AgDR-LOCAL-0028).
  @UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
  @Post(':id/fork')
  @ApiOperation({ summary: 'Fork a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, type: CollectionDto })
  async fork(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionDto> {
    const entry = await this.collectionService.fork(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'List the members of a collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: [CollectionMemberDto] })
  async listMembers(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CollectionMemberDto[]> {
    const members = await this.collectionService.listMembers(
      BigInt(id),
      BigInt(user.id),
      organizationId,
    );
    return members.map((m) => this.toMemberDto(m));
  }

  // Adding members (team collaboration, roles) = PRO (AgDR-LOCAL-0028). Reading
  // (GET) and removing a member (downgrade cleanup — never trap a user) stay free.
  @UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
  @Post(':id/members')
  @ApiOperation({ summary: 'Add a member to the collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, type: CollectionMemberDto })
  async addMember(
    @Param('id', IdPipe) id: number,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CollectionMemberDto> {
    const membership = await this.collectionService.addMember(
      BigInt(id),
      BigInt(dto.userId),
      dto.role,
      BigInt(user.id),
    );
    return this.toMemberDto(membership);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member from the collection' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'userId', type: Number })
  @ApiResponse({ status: 204, description: 'Member removed' })
  async removeMember(
    @Param('id', IdPipe) id: number,
    @Param('userId', IdPipe) userId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.collectionService.removeMember(BigInt(id), BigInt(userId), BigInt(user.id));
  }

  // Map the raw Prisma row (BigInt ids) to a serializable DTO — returning it
  // directly throws on BigInt→JSON serialization (→ 500).
  private toMemberDto(membership: {
    id: bigint;
    collectionId: bigint;
    userId: bigint;
    role: string;
    createdAt: Date;
  }): CollectionMemberDto {
    return {
      id: Number(membership.id),
      collectionId: Number(membership.collectionId),
      userId: Number(membership.userId),
      role: membership.role,
      createdAt: membership.createdAt,
    };
  }

  private toDto(entry: {
    id: bigint;
    name: string;
    moduleId: string;
    visibility: string;
    editPolicy: string;
    forkable: boolean;
    system: boolean;
    defaultCollection: boolean;
    forkedFromId: bigint | null;
    organizationId: bigint;
    createdById: bigint | null;
    createdAt: Date;
    updatedAt: Date;
  }): CollectionDto {
    const dto = new CollectionDto();
    dto.id = Number(entry.id);
    dto.name = entry.name;
    dto.moduleId = entry.moduleId;
    dto.visibility = entry.visibility;
    dto.editPolicy = entry.editPolicy;
    dto.forkable = entry.forkable;
    dto.system = entry.system;
    dto.defaultCollection = entry.defaultCollection;
    dto.forkedFromId = entry.forkedFromId ? Number(entry.forkedFromId) : null;
    dto.organizationId = Number(entry.organizationId);
    dto.createdById = entry.createdById ? Number(entry.createdById) : null;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
