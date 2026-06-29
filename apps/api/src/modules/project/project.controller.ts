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
import { CreateExperimentDto } from './dto/create-experiment.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateProjectMemberDto } from './dto/create-project-member.dto';
import { ExperimentDto } from './dto/experiment.dto';
import { MilestoneDto } from './dto/milestone.dto';
import { ProjectDto } from './dto/project.dto';
import { ProjectMemberDto } from './dto/project-member.dto';
import { UpdateExperimentDto } from './dto/update-experiment.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateProjectMemberDto } from './dto/update-project-member.dto';
import { ProjectService } from './project.service';

type ProjectModel = Awaited<ReturnType<ProjectService['findById']>>;
type MilestoneModel = Awaited<ReturnType<ProjectService['findMilestoneById']>>;
type ExperimentModel = Awaited<ReturnType<ProjectService['findExperimentById']>>;
type ProjectMemberModel = Awaited<ReturnType<ProjectService['createMember']>>;

@ApiTags('Projects')
@ApiBearerAuth()
@Controller('projects')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  // ──────────────── Project CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my projects' })
  @ApiCollectionResponse(ProjectDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ProjectDto>> {
    const projects = await this.projectService.findAll(organizationId, BigInt(user.id));
    return toCollection(projects.map((p) => this.toProjectDto(p)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my projects (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ProjectDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<ProjectDto>> {
    const result = await this.projectService.findPaged(organizationId, BigInt(user.id), page, size);
    return toPage(
      result.content.map((p) => this.toProjectDto(p)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search projects' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ProjectDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ProjectDto>> {
    const projects = await this.projectService.search(organizationId, BigInt(user.id), query);
    return toCollection(projects.map((p) => this.toProjectDto(p)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search projects (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ProjectDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<ProjectDto>> {
    const result = await this.projectService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((p) => this.toProjectDto(p)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export projects as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.projectService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="projects-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a project by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ProjectDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectDto> {
    const project = await this.projectService.findById(BigInt(id), organizationId, BigInt(user.id));
    return this.toProjectDto(project);
  }

  @Post()
  @ApiOperation({ summary: 'Create a project' })
  @ApiResponse({ status: 201, type: ProjectDto })
  async create(
    @Body() dto: CreateProjectDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectDto> {
    const project = await this.projectService.create(dto, organizationId, BigInt(user.id));
    return this.toProjectDto(project);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a project' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ProjectDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateProjectDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectDto> {
    const project = await this.projectService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toProjectDto(project);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete projects in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted projects' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.projectService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore projects in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored projects' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.projectService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a project (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.projectService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted project' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ProjectDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectDto> {
    const project = await this.projectService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toProjectDto(project);
  }

  // ──────────────── Milestone (nested) ────────────────

  @Get(':projectId/milestones')
  @ApiOperation({ summary: 'List milestones of a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiCollectionResponse(MilestoneDto)
  async findAllMilestones(
    @Param('projectId', IdPipe) projectId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<MilestoneDto>> {
    const milestones = await this.projectService.findAllMilestones(
      BigInt(projectId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(milestones.map((m) => this.toMilestoneDto(m)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':projectId/milestones/search')
  @ApiOperation({ summary: 'Search milestones in a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(MilestoneDto)
  async searchMilestones(
    @Param('projectId', IdPipe) projectId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<MilestoneDto>> {
    const milestones = await this.projectService.searchMilestones(
      BigInt(projectId),
      organizationId,
      BigInt(user.id),
      query,
    );
    return toCollection(milestones.map((m) => this.toMilestoneDto(m)));
  }

  @Get(':projectId/milestones/:milestoneId')
  @ApiOperation({ summary: 'Get a milestone by ID' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'milestoneId', type: Number })
  @ApiResponse({ status: 200, type: MilestoneDto })
  async findMilestoneById(
    @Param('projectId', IdPipe) projectId: number,
    @Param('milestoneId', IdPipe) milestoneId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MilestoneDto> {
    const milestone = await this.projectService.findMilestoneById(
      BigInt(projectId),
      BigInt(milestoneId),
      organizationId,
      BigInt(user.id),
    );
    return this.toMilestoneDto(milestone);
  }

  @Post(':projectId/milestones')
  @ApiOperation({ summary: 'Create a milestone in a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: MilestoneDto })
  async createMilestone(
    @Param('projectId', IdPipe) projectId: number,
    @Body() dto: CreateMilestoneDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MilestoneDto> {
    const milestone = await this.projectService.createMilestone(
      BigInt(projectId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMilestoneDto(milestone);
  }

  @Put(':projectId/milestones/:milestoneId')
  @ApiOperation({ summary: 'Update a milestone' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'milestoneId', type: Number })
  @ApiResponse({ status: 200, type: MilestoneDto })
  async updateMilestone(
    @Param('projectId', IdPipe) projectId: number,
    @Param('milestoneId', IdPipe) milestoneId: number,
    @Body() dto: UpdateMilestoneDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MilestoneDto> {
    const milestone = await this.projectService.updateMilestone(
      BigInt(projectId),
      BigInt(milestoneId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMilestoneDto(milestone);
  }

  @Delete(':projectId/milestones/:milestoneId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a milestone (hard delete)' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'milestoneId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteMilestone(
    @Param('projectId', IdPipe) projectId: number,
    @Param('milestoneId', IdPipe) milestoneId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.projectService.deleteMilestone(
      BigInt(projectId),
      BigInt(milestoneId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Experiment (nested) ────────────────

  @Get(':projectId/experiments')
  @ApiOperation({ summary: 'List experiments of a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiCollectionResponse(ExperimentDto)
  async findAllExperiments(
    @Param('projectId', IdPipe) projectId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ExperimentDto>> {
    const experiments = await this.projectService.findAllExperiments(
      BigInt(projectId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(experiments.map((e) => this.toExperimentDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':projectId/experiments/search')
  @ApiOperation({ summary: 'Search experiments in a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ExperimentDto)
  async searchExperiments(
    @Param('projectId', IdPipe) projectId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ExperimentDto>> {
    const experiments = await this.projectService.searchExperiments(
      BigInt(projectId),
      organizationId,
      BigInt(user.id),
      query,
    );
    return toCollection(experiments.map((e) => this.toExperimentDto(e)));
  }

  @Get(':projectId/experiments/:experimentId')
  @ApiOperation({ summary: 'Get an experiment by ID' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'experimentId', type: Number })
  @ApiResponse({ status: 200, type: ExperimentDto })
  async findExperimentById(
    @Param('projectId', IdPipe) projectId: number,
    @Param('experimentId', IdPipe) experimentId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ExperimentDto> {
    const experiment = await this.projectService.findExperimentById(
      BigInt(projectId),
      BigInt(experimentId),
      organizationId,
      BigInt(user.id),
    );
    return this.toExperimentDto(experiment);
  }

  @Post(':projectId/experiments')
  @ApiOperation({ summary: 'Create an experiment in a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: ExperimentDto })
  async createExperiment(
    @Param('projectId', IdPipe) projectId: number,
    @Body() dto: CreateExperimentDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ExperimentDto> {
    const experiment = await this.projectService.createExperiment(
      BigInt(projectId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toExperimentDto(experiment);
  }

  @Put(':projectId/experiments/:experimentId')
  @ApiOperation({ summary: 'Update an experiment' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'experimentId', type: Number })
  @ApiResponse({ status: 200, type: ExperimentDto })
  async updateExperiment(
    @Param('projectId', IdPipe) projectId: number,
    @Param('experimentId', IdPipe) experimentId: number,
    @Body() dto: UpdateExperimentDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ExperimentDto> {
    const experiment = await this.projectService.updateExperiment(
      BigInt(projectId),
      BigInt(experimentId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toExperimentDto(experiment);
  }

  @Delete(':projectId/experiments/:experimentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an experiment (hard delete)' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'experimentId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteExperiment(
    @Param('projectId', IdPipe) projectId: number,
    @Param('experimentId', IdPipe) experimentId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.projectService.deleteExperiment(
      BigInt(projectId),
      BigInt(experimentId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── ProjectMember (nested) ────────────────

  @Get(':projectId/members')
  @ApiOperation({ summary: 'List members of a project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiCollectionResponse(ProjectMemberDto)
  async findAllMembers(
    @Param('projectId', IdPipe) projectId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ProjectMemberDto>> {
    const members = await this.projectService.findAllMembers(
      BigInt(projectId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(members.map((m) => this.toMemberDto(m)));
  }

  @Post(':projectId/members')
  @ApiOperation({ summary: 'Add a member to the project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: ProjectMemberDto })
  async createMember(
    @Param('projectId', IdPipe) projectId: number,
    @Body() dto: CreateProjectMemberDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectMemberDto> {
    const member = await this.projectService.createMember(
      BigInt(projectId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMemberDto(member);
  }

  @Put(':projectId/members/:memberId')
  @ApiOperation({ summary: "Update a member's role" })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'memberId', type: Number })
  @ApiResponse({ status: 200, type: ProjectMemberDto })
  async updateMember(
    @Param('projectId', IdPipe) projectId: number,
    @Param('memberId', IdPipe) memberId: number,
    @Body() dto: UpdateProjectMemberDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ProjectMemberDto> {
    const member = await this.projectService.updateMember(
      BigInt(projectId),
      BigInt(memberId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMemberDto(member);
  }

  @Delete(':projectId/members/:memberId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member from the project' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'memberId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteMember(
    @Param('projectId', IdPipe) projectId: number,
    @Param('memberId', IdPipe) memberId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.projectService.deleteMember(
      BigInt(projectId),
      BigInt(memberId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Mappers ────────────────

  private toProjectDto(project: ProjectModel): ProjectDto {
    const dto = new ProjectDto();
    dto.id = Number(project.id);
    dto.name = project.name;
    dto.description = project.description;
    dto.status = project.status;
    dto.startDate = project.startDate;
    dto.endDate = project.endDate;
    dto.collectionId = project.collectionId ? Number(project.collectionId) : null;
    dto.memberCount = project._count.members;
    dto.milestoneCount = project._count.milestones;
    dto.experimentCount = project._count.experiments;
    dto.createdById = project.createdById === null ? null : Number(project.createdById);
    dto.deletedAt = project.deletedAt;
    dto.createdAt = project.createdAt;
    dto.updatedAt = project.updatedAt;
    return dto;
  }

  private toMilestoneDto(milestone: MilestoneModel): MilestoneDto {
    const dto = new MilestoneDto();
    dto.id = Number(milestone.id);
    dto.projectId = Number(milestone.projectId);
    dto.name = milestone.name;
    dto.dueDate = milestone.dueDate;
    dto.status = milestone.status;
    dto.description = milestone.description;
    dto.createdById = milestone.createdById === null ? null : Number(milestone.createdById);
    dto.createdAt = milestone.createdAt;
    dto.updatedAt = milestone.updatedAt;
    return dto;
  }

  private toExperimentDto(experiment: ExperimentModel): ExperimentDto {
    const dto = new ExperimentDto();
    dto.id = Number(experiment.id);
    dto.projectId = Number(experiment.projectId);
    dto.milestoneId = experiment.milestoneId ? Number(experiment.milestoneId) : null;
    dto.name = experiment.name;
    dto.protocol = experiment.protocol;
    dto.status = experiment.status;
    dto.kanbanStatus = experiment.kanbanStatus;
    dto.assigneeId = experiment.assigneeId ? Number(experiment.assigneeId) : null;
    dto.assigneeName = experiment.assigneeName;
    dto.startDate = experiment.startDate;
    dto.endDate = experiment.endDate;
    dto.notes = experiment.notes;
    dto.createdById = experiment.createdById === null ? null : Number(experiment.createdById);
    dto.createdAt = experiment.createdAt;
    dto.updatedAt = experiment.updatedAt;
    return dto;
  }

  private toMemberDto(member: ProjectMemberModel): ProjectMemberDto {
    const dto = new ProjectMemberDto();
    dto.id = Number(member.id);
    dto.projectId = Number(member.projectId);
    dto.userId = Number(member.userId);
    dto.role = member.role;
    dto.userName = member.user ? `${member.user.firstName} ${member.user.lastName}`.trim() : null;
    dto.userEmail = member.user?.email ?? null;
    dto.userAvatarId = member.user?.avatarId ?? null;
    dto.createdAt = member.createdAt;
    dto.updatedAt = member.updatedAt;
    return dto;
  }
}
