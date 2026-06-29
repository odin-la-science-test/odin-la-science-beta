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

import { Action } from '../../auth/casl/casl-action.enum';
import { CheckPolicies } from '../../auth/casl/check-policies.decorator';
import { PoliciesGuard } from '../../auth/casl/policies.guard';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { SkipProTier } from '../../auth/skip-pro-tier.decorator';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { UserRole } from '../../common/enums';
import { IdPipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { AddOrgMemberDto } from './dto/add-org-member.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { CreateSupervisionDto } from './dto/create-supervision.dto';
import { OrgMemberDto } from './dto/org-member.dto';
import { OrgSupervisionDto } from './dto/org-supervision.dto';
import { OrganizationDto } from './dto/organization.dto';
import { ProvisionOrganizationDto } from './dto/provision-organization.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { UpdateSeatsDto } from './dto/update-seats.dto';
import type {
  EnrichedMember,
  EnrichedSupervision,
  OrganizationWithSeats,
} from './organization.service';
import { OrganizationService } from './organization.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@Controller('organizations')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  // Listing is exempt from the class PRO gate so an invited FREE user can see
  // (and then accept) a pending invitation — otherwise the lifecycle deadlocks
  // (#231). It is still scoped to the caller's own memberships in the service.
  @SkipProTier()
  @Get()
  @ApiOperation({
    summary: 'List organizations the user is a member of',
  })
  @ApiCollectionResponse(OrganizationDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<OrganizationDto>> {
    const entries = await this.organizationService.findAllForUser(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: 'List all organizations (admin)' })
  @ApiCollectionResponse(OrganizationDto)
  async findAllAdmin(): Promise<Collection<OrganizationDto>> {
    const entries = await this.organizationService.findAll();
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('search')
  @ApiOperation({ summary: 'Search organizations' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(OrganizationDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<OrganizationDto>> {
    const entries = await this.organizationService.search(BigInt(user.id), query ?? '');
    return toCollection(entries.map((o) => this.toDto(o)));
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get an organization by ID (members only)',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OrganizationDto })
  @ApiResponse({ status: 403, description: 'Not a member' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<OrganizationDto> {
    await this.organizationService.assertMembership(BigInt(id), BigInt(user.id));
    const entry = await this.organizationService.findById(BigInt(id));
    return this.toDto(entry);
  }

  // Admin provisioning only: create() resolves `dto.ownerEmail` to ANY user and
  // makes them an ACTIVE OWNER, so it must be SITE_ADMIN-gated (matches the
  // `adminOrganization` UI + the DTO's "admin provisioning" intent) — otherwise
  // any PRO user could appoint an arbitrary user as owner without consent (#233).
  @UseGuards(RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create an organization (admin provisioning)' })
  @ApiResponse({ status: 201, type: OrganizationDto })
  async create(
    @Body() dto: CreateOrganizationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrganizationDto> {
    const entry = await this.organizationService.create(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  // AgDR-LOCAL-0042 — manual PRO provisioning: the audited admin write-path that
  // replaces hand-SQL/Prisma-Studio. The future Stripe webhook (AgDR-0097)
  // reuses the same service method; only the trigger changes.
  @UseGuards(RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @Post(':id/provisioning')
  @ApiOperation({ summary: 'Provision an organization: tier / discount / paidUntil (SITE_ADMIN)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OrganizationDto })
  async provision(
    @Param('id', IdPipe) id: number,
    @Body() dto: ProvisionOrganizationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrganizationDto> {
    const entry = await this.organizationService.provision(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an organization' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OrganizationDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateOrganizationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrganizationDto> {
    const entry = await this.organizationService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an organization (owner)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Organization deleted' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.organizationService.delete(BigInt(id), BigInt(user.id));
  }

  @CheckPolicies((ability) => ability.can(Action.Manage, 'Organization'))
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @Patch(':id/seats')
  @ApiOperation({
    summary: 'Set allocated seats for an organization (admin)',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OrganizationDto })
  @ApiResponse({
    status: 403,
    description: 'Admin access only',
  })
  async updateSeats(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateSeatsDto,
  ): Promise<OrganizationDto> {
    const entry = await this.organizationService.updateSeats(BigInt(id), dto);
    return this.toDto(entry);
  }

  // ── Members ─────────────────────────────────

  @Get(':orgId/members')
  @ApiOperation({
    summary: 'List members of an organization (members only)',
  })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiCollectionResponse(OrgMemberDto)
  async getMembers(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<OrgMemberDto>> {
    const members = await this.organizationService.getMembers(BigInt(orgId), BigInt(user.id));
    return toCollection(members.map((m) => this.toMemberDto(m)));
  }

  @Post(':orgId/members')
  @ApiOperation({ summary: 'Add a member to the organization' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiResponse({ status: 201, type: OrgMemberDto })
  async addMember(
    @Param('orgId', IdPipe) orgId: number,
    @Body() dto: AddOrgMemberDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrgMemberDto> {
    const member = await this.organizationService.addMember(
      BigInt(orgId),
      dto.email,
      dto.role,
      BigInt(user.id),
    );
    return this.toMemberDto(member);
  }

  // The accept route is the ONLY INVITED→ACTIVE path; an invited user is FREE
  // until they accept, so it must be exempt from the class PRO gate or the
  // invitation can never be accepted (#231).
  @SkipProTier()
  @Post(':orgId/members/accept')
  @ApiOperation({ summary: 'Accept my invitation to an organization' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiResponse({ status: 201, type: OrgMemberDto })
  async acceptInvitation(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<OrgMemberDto> {
    const member = await this.organizationService.acceptInvitation(BigInt(orgId), BigInt(user.id));
    return this.toMemberDto(member);
  }

  // Static `leave` must precede the `:userId` route so NestJS does not route
  // /members/leave into removeMember with userId='leave'.
  @Delete(':orgId/members/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave an organization' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiResponse({ status: 204, description: 'Organization left' })
  async leaveOrganization(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.organizationService.leaveOrganization(BigInt(orgId), BigInt(user.id));
  }

  @Put(':orgId/members/:membershipId/role')
  @ApiOperation({ summary: "Update a member's role" })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiParam({ name: 'membershipId', type: Number })
  @ApiResponse({ status: 200, type: OrgMemberDto })
  async updateMemberRole(
    @Param('orgId', IdPipe) orgId: number,
    @Param('membershipId', IdPipe) membershipId: number,
    @Body() dto: UpdateMemberRoleDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrgMemberDto> {
    const member = await this.organizationService.updateMemberRole(
      BigInt(orgId),
      BigInt(membershipId),
      dto.role,
      BigInt(user.id),
    );
    return this.toMemberDto(member);
  }

  @Delete(':orgId/members/:membershipId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member from the organization' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiParam({ name: 'membershipId', type: Number })
  @ApiResponse({ status: 204, description: 'Member removed' })
  async removeMember(
    @Param('orgId', IdPipe) orgId: number,
    @Param('membershipId', IdPipe) membershipId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.organizationService.removeMember(
      BigInt(orgId),
      BigInt(membershipId),
      BigInt(user.id),
    );
  }

  // ── Supervisions ────────────────────────────

  @Get(':orgId/supervisions')
  @ApiOperation({
    summary: 'List supervisions of an organization (members only)',
  })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiCollectionResponse(OrgSupervisionDto)
  async getSupervisions(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<OrgSupervisionDto>> {
    const supervisions = await this.organizationService.getSupervisions(
      BigInt(orgId),
      BigInt(user.id),
    );
    return toCollection(supervisions.map((s) => this.toSupervisionDto(s)));
  }

  // Static segments precede no param route here, but keep them grouped.
  @Get(':orgId/supervisions/my-supervisees')
  @ApiOperation({ summary: 'List people I supervise' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiCollectionResponse(OrgSupervisionDto)
  async getMySupervisees(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<OrgSupervisionDto>> {
    const supervisions = await this.organizationService.getMySupervisees(
      BigInt(orgId),
      BigInt(user.id),
    );
    return toCollection(supervisions.map((s) => this.toSupervisionDto(s)));
  }

  @Get(':orgId/supervisions/my-supervisors')
  @ApiOperation({ summary: 'List my supervisors' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiCollectionResponse(OrgSupervisionDto)
  async getMySupervisors(
    @Param('orgId', IdPipe) orgId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<OrgSupervisionDto>> {
    const supervisions = await this.organizationService.getMySupervisors(
      BigInt(orgId),
      BigInt(user.id),
    );
    return toCollection(supervisions.map((s) => this.toSupervisionDto(s)));
  }

  @Post(':orgId/supervisions')
  @ApiOperation({ summary: 'Create a supervision' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiResponse({ status: 201, type: OrgSupervisionDto })
  async createSupervision(
    @Param('orgId', IdPipe) orgId: number,
    @Body() dto: CreateSupervisionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<OrgSupervisionDto> {
    const supervision = await this.organizationService.createSupervision(
      BigInt(orgId),
      BigInt(dto.supervisorId),
      BigInt(dto.superviseeId),
      BigInt(user.id),
    );
    return this.toSupervisionDto(supervision);
  }

  @Delete(':orgId/supervisions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a supervision' })
  @ApiParam({ name: 'orgId', type: Number })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Supervision deleted' })
  async deleteSupervision(
    @Param('orgId', IdPipe) orgId: number,
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.organizationService.deleteSupervision(BigInt(orgId), BigInt(id), BigInt(user.id));
  }

  private toDto(entry: OrganizationWithSeats): OrganizationDto {
    const dto = new OrganizationDto();
    dto.id = Number(entry.id);
    dto.name = entry.name;
    dto.description = entry.description;
    dto.type = entry.type;
    dto.website = entry.website;
    dto.createdById = Number(entry.createdById);
    dto.createdByName = entry.createdByName;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    dto.seatsTotal = entry.seatsTotal;
    dto.seatsUsed = entry.seatsUsed;
    dto.memberCount = entry.memberCount;
    dto.tier = entry.tier;
    dto.discount = entry.discount;
    dto.paidUntil = entry.paidUntil;
    return dto;
  }

  private toMemberDto(member: EnrichedMember): OrgMemberDto {
    const dto = new OrgMemberDto();
    dto.id = Number(member.id);
    dto.organizationId = Number(member.organizationId);
    dto.organizationName = member.organizationName;
    dto.userId = Number(member.userId);
    dto.userEmail = member.userEmail;
    dto.userFullName = member.userFullName;
    dto.userAvatarId = member.userAvatarId;
    dto.role = member.role;
    dto.status = member.status;
    dto.joinedAt = member.joinedAt;
    dto.updatedAt = member.updatedAt;
    return dto;
  }

  private toSupervisionDto(supervision: EnrichedSupervision): OrgSupervisionDto {
    const dto = new OrgSupervisionDto();
    dto.id = Number(supervision.id);
    dto.supervisorId = Number(supervision.supervisorId);
    dto.supervisorName = supervision.supervisorName;
    dto.supervisorAvatarId = supervision.supervisorAvatarId;
    dto.superviseeId = Number(supervision.superviseeId);
    dto.superviseeName = supervision.superviseeName;
    dto.superviseeAvatarId = supervision.superviseeAvatarId;
    dto.organizationId = Number(supervision.organizationId);
    dto.createdAt = supervision.createdAt;
    return dto;
  }
}
