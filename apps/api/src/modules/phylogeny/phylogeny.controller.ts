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
import { Throttle } from '@nestjs/throttler';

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
import { CreatePhyloNodeDto } from './dto/create-phylo-node.dto';
import { CreatePhyloTreeDto } from './dto/create-phylo-tree.dto';
import { PhyloNodeDto } from './dto/phylo-node.dto';
import { PhyloTreeDto } from './dto/phylo-tree.dto';
import { UpdatePhyloNodeDto } from './dto/update-phylo-node.dto';
import { UpdatePhyloTreeDto } from './dto/update-phylo-tree.dto';
import { PhylogenyService } from './phylogeny.service';

type PhyloTreeModel = Awaited<ReturnType<PhylogenyService['findTreeById']>>;
type PhyloNodeModel = Awaited<ReturnType<PhylogenyService['findNodeById']>>;

@ApiTags('Phylogeny')
@ApiBearerAuth()
@Controller('phylo-trees')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class PhylogenyController {
  constructor(private readonly phylogenyService: PhylogenyService) {}

  // ──────────────── PhyloTree CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my phylogenetic trees' })
  @ApiCollectionResponse(PhyloTreeDto)
  async findAllTrees(@CurrentOrg() organizationId: bigint): Promise<Collection<PhyloTreeDto>> {
    const trees = await this.phylogenyService.findAllTrees(organizationId);
    return toCollection(trees.map((t) => this.toTreeDto(t)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my phylogenetic trees (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(PhyloTreeDto)
  async findTreesPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<PhyloTreeDto>> {
    const result = await this.phylogenyService.findTreesPaged(organizationId, page, size);
    return toPage(
      result.content.map((t) => this.toTreeDto(t)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search phylogenetic trees' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(PhyloTreeDto)
  async searchTrees(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<PhyloTreeDto>> {
    const trees = await this.phylogenyService.searchTrees(organizationId, query);
    return toCollection(trees.map((t) => this.toTreeDto(t)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search phylogenetic trees (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(PhyloTreeDto)
  async searchTreesPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<PhyloTreeDto>> {
    const result = await this.phylogenyService.searchTreesPaged(organizationId, query, page, size);
    return toPage(
      result.content.map((t) => this.toTreeDto(t)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a phylogenetic tree by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: PhyloTreeDto })
  async findTreeById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<PhyloTreeDto> {
    const tree = await this.phylogenyService.findTreeById(BigInt(id), organizationId);
    return this.toTreeDto(tree);
  }

  @Post()
  @ApiOperation({ summary: 'Create a phylogenetic tree' })
  @ApiResponse({ status: 201, type: PhyloTreeDto })
  async createTree(
    @Body() dto: CreatePhyloTreeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PhyloTreeDto> {
    const tree = await this.phylogenyService.createTree(dto, organizationId, BigInt(user.id));
    return this.toTreeDto(tree);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a phylogenetic tree' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: PhyloTreeDto })
  async updateTree(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdatePhyloTreeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PhyloTreeDto> {
    const tree = await this.phylogenyService.updateTree(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toTreeDto(tree);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete phylogenetic trees in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted trees' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.phylogenyService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore phylogenetic trees in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored trees' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.phylogenyService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a phylogenetic tree (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async deleteTree(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.phylogenyService.deleteTree(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted phylogenetic tree' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: PhyloTreeDto })
  async restoreTree(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PhyloTreeDto> {
    const tree = await this.phylogenyService.restoreTree(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toTreeDto(tree);
  }

  // ──────────────── PhyloNode (nested under tree) ────────────────

  @Get(':treeId/nodes')
  @ApiOperation({ summary: 'List nodes of a phylogenetic tree' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiCollectionResponse(PhyloNodeDto)
  async findAllNodes(
    @Param('treeId', IdPipe) treeId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<PhyloNodeDto>> {
    const nodes = await this.phylogenyService.findAllNodes(BigInt(treeId), organizationId);
    return toCollection(nodes.map((n) => this.toNodeDto(n)));
  }

  @Post(':treeId/nodes')
  @ApiOperation({ summary: 'Create a node in a phylogenetic tree' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiResponse({ status: 201, type: PhyloNodeDto })
  async createNode(
    @Param('treeId', IdPipe) treeId: number,
    @Body() dto: CreatePhyloNodeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PhyloNodeDto> {
    const node = await this.phylogenyService.createNode(
      BigInt(treeId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toNodeDto(node);
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':treeId/nodes/search')
  @ApiOperation({ summary: 'Search nodes in a phylogenetic tree' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(PhyloNodeDto)
  async searchNodes(
    @Param('treeId', IdPipe) treeId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<PhyloNodeDto>> {
    const nodes = await this.phylogenyService.searchNodes(BigInt(treeId), organizationId, query);
    return toCollection(nodes.map((n) => this.toNodeDto(n)));
  }

  @Get(':treeId/nodes/:nodeId')
  @ApiOperation({ summary: 'Get a node by ID' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiParam({ name: 'nodeId', type: Number })
  @ApiResponse({ status: 200, type: PhyloNodeDto })
  async findNodeById(
    @Param('treeId', IdPipe) treeId: number,
    @Param('nodeId', IdPipe) nodeId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<PhyloNodeDto> {
    const node = await this.phylogenyService.findNodeById(
      BigInt(treeId),
      BigInt(nodeId),
      organizationId,
    );
    return this.toNodeDto(node);
  }

  @Put(':treeId/nodes/:nodeId')
  @ApiOperation({ summary: 'Update a node' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiParam({ name: 'nodeId', type: Number })
  @ApiResponse({ status: 200, type: PhyloNodeDto })
  async updateNode(
    @Param('treeId', IdPipe) treeId: number,
    @Param('nodeId', IdPipe) nodeId: number,
    @Body() dto: UpdatePhyloNodeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PhyloNodeDto> {
    const node = await this.phylogenyService.updateNode(
      BigInt(treeId),
      BigInt(nodeId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toNodeDto(node);
  }

  @Delete(':treeId/nodes/:nodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a node (hard delete)' })
  @ApiParam({ name: 'treeId', type: Number })
  @ApiParam({ name: 'nodeId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteNode(
    @Param('treeId', IdPipe) treeId: number,
    @Param('nodeId', IdPipe) nodeId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.phylogenyService.deleteNode(
      BigInt(treeId),
      BigInt(nodeId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Mappers ────────────────

  private toTreeDto(tree: PhyloTreeModel): PhyloTreeDto {
    const dto = new PhyloTreeDto();
    dto.id = Number(tree.id);
    dto.name = tree.name;
    dto.method = tree.method;
    dto.drawingMode = tree.drawingMode;
    dto.description = tree.description;
    dto.nodeCount = tree._count.nodes;
    dto.organizationId = Number(tree.organizationId);
    dto.createdById = tree.createdById === null ? null : Number(tree.createdById);
    dto.deletedAt = tree.deletedAt;
    dto.createdAt = tree.createdAt;
    dto.updatedAt = tree.updatedAt;
    return dto;
  }

  private toNodeDto(node: PhyloNodeModel): PhyloNodeDto {
    const dto = new PhyloNodeDto();
    dto.id = Number(node.id);
    dto.treeId = Number(node.treeId);
    dto.label = node.label;
    dto.parentNodeId = node.parentNodeId ? Number(node.parentNodeId) : null;
    dto.branchLength = node.branchLength;
    dto.linkedSpeciesModule = node.linkedSpeciesModule;
    dto.linkedSpeciesId = node.linkedSpeciesId ? Number(node.linkedSpeciesId) : null;
    dto.childCount = node._count.children;
    dto.organizationId = Number(node.organizationId);
    dto.createdById = node.createdById === null ? null : Number(node.createdById);
    dto.createdAt = node.createdAt;
    dto.updatedAt = node.updatedAt;
    return dto;
  }
}
