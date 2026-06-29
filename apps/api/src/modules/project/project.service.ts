import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Experiment, Milestone, Prisma, Project, ProjectMember, User } from '@prisma/client';
import { KanbanStatus, MemberRole, ProjectStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import { resolveOptionalBigInt, resolveOptionalDate } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExperimentDto } from './dto/create-experiment.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateProjectMemberDto } from './dto/create-project-member.dto';
import { UpdateExperimentDto } from './dto/update-experiment.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateProjectMemberDto } from './dto/update-project-member.dto';

export type ProjectMemberWithUser = ProjectMember & {
  user: Pick<User, 'firstName' | 'lastName' | 'email' | 'avatarId'>;
};

// Project reads carry the member/milestone/experiment counts for the DTO.
const projectCountInclude = {
  _count: { select: { members: true, milestones: true, experiments: true } },
} satisfies Prisma.ProjectInclude;

export type ProjectWithCount = Prisma.ProjectGetPayload<{
  include: typeof projectCountInclude;
}>;

// Experiment holds only an assignee id (no relation) — the display name is
// resolved by a batched user lookup and attached here.
export type ExperimentWithAssignee = Experiment & {
  assigneeName: string | null;
};

/** Access level required on the parent project for a nested read/write (AgDR-LOCAL-0023). */
type ProjectAccess = 'view' | 'edit';

@Injectable()
export class ProjectService extends BaseCollectionService {
  protected readonly entityType = 'project';
  protected get delegate(): CollectionDelegate {
    return this.prisma.project;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'project';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(BigInt(collectionId), userId, [
      organizationId,
    ]);
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  // ──────────────── Assignee-name enrichment ────────────────

  private async enrichExperiments(experiments: Experiment[]): Promise<ExperimentWithAssignee[]> {
    const assigneeIds = [
      ...new Set(experiments.map((e) => e.assigneeId).filter((id): id is bigint => id !== null)),
    ];
    if (assigneeIds.length === 0) {
      return experiments.map((e) => ({ ...e, assigneeName: null }));
    }
    const users = await this.prisma.user.findMany({
      where: { id: { in: assigneeIds } },
      select: { id: true, firstName: true, lastName: true },
    });
    const nameById = new Map(
      users.map((u) => [u.id.toString(), `${u.firstName} ${u.lastName}`.trim()]),
    );
    return experiments.map((e) => ({
      ...e,
      assigneeName: e.assigneeId ? (nameById.get(e.assigneeId.toString()) ?? null) : null,
    }));
  }

  private async enrichExperiment(experiment: Experiment): Promise<ExperimentWithAssignee> {
    const [enriched] = await this.enrichExperiments([experiment]);
    return enriched!;
  }

  // ──────────────── Project ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<ProjectWithCount[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.project.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
      include: projectCountInclude,
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: ProjectWithCount[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.ProjectWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: projectCountInclude,
      }),
      this.prisma.project.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<ProjectWithCount> {
    const project = await this.prisma.project.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: projectCountInclude,
    });
    if (project) return project;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
      include: projectCountInclude,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Project ${id} not found`);
  }

  async search(organizationId: bigint, userId: bigint, query: string): Promise<ProjectWithCount[]> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    return this.prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: projectCountInclude,
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: ProjectWithCount[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: projectCountInclude,
      }),
      this.prisma.project.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.ProjectWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        orgOrCollectionScope(organizationId, viewable),
        {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async create(
    dto: CreateProjectDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ProjectWithCount> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const created = await this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name: dto.name,
          description: dto.description ?? null,
          status: coerceEnum(ProjectStatus, dto.status) ?? 'DRAFT',
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          endDate: dto.endDate ? new Date(dto.endDate) : null,
          collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
          organizationId,
          createdById: userId,
        },
      });

      // The creator is automatically added as OWNER
      await tx.projectMember.create({
        data: { projectId: project.id, userId, role: 'OWNER' },
      });

      // Optional initial members (co-owners, technicians, etc.)
      if (dto.initialMembers?.length) {
        const unique = new Map<bigint, string>();
        for (const m of dto.initialMembers) {
          const uid = BigInt(m.userId);
          if (uid !== userId) unique.set(uid, m.role ?? 'CONTRIBUTOR');
        }
        if (unique.size > 0) {
          await tx.projectMember.createMany({
            data: Array.from(unique.entries()).map(([userId, role]) => ({
              projectId: project.id,
              userId,
              role: coerceEnum(MemberRole, role) ?? 'CONTRIBUTOR',
            })),
            skipDuplicates: true,
          });
        }
      }

      // soft-delete-no-leak:allow — re-read by id of the row just created/updated
      // in this same transaction; it is provably live, deletedAt filter moot.
      return tx.project.findUniqueOrThrow({
        where: { id: project.id },
        include: projectCountInclude,
      });
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateProjectDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ProjectWithCount> {
    // Write authz: owner or OWNER-role member only — a read-only OBSERVER member
    // must not be able to edit the project (BOLA, AgDR-0213). findById grants read
    // to any member regardless of role, so it is the wrong gate for a mutation.
    await this.verifyProjectOwnership(id, organizationId, userId);
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        status: coerceEnum(ProjectStatus, dto.status),
        startDate: resolveOptionalDate(dto.startDate),
        endDate: resolveOptionalDate(dto.endDate),
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
      include: projectCountInclude,
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    // Write authz: owner or OWNER-role member only (not a read-only OBSERVER).
    await this.verifyProjectOwnership(id, organizationId, userId);
    await this.prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<ProjectWithCount> {
    const project = await this.prisma.project.findFirst({
      where: {
        id,
        organizationId,
        deletedAt: { not: null },
        members: { some: { userId, role: 'OWNER' } },
      },
    });
    if (!project) {
      throw new NotFoundException(`Deleted project ${id} not found`);
    }
    const restored = await this.prisma.project.update({
      where: { id },
      data: { deletedAt: null },
      include: projectCountInclude,
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  // ──────────────── Ownership verification ────────────────

  /**
   * Parent gate for the project and its nested milestones / experiments /
   * members. Primary path: the project belongs to the caller's org AND the
   * caller is an OWNER-role member (pre-existing write authz, AgDR-0213).
   * Fallback (AgDR-LOCAL-0023): children inherit access through the project
   * record — a caller who may view the project's collection may read them, a
   * collection EDITOR may mutate them.
   */
  private async verifyProjectAccess(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: ProjectAccess,
  ): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId, deletedAt: null },
    });
    if (project) {
      const ownerMember = await this.prisma.projectMember.findFirst({
        where: { projectId, userId, role: 'OWNER' },
      });
      if (ownerMember) return project;
    }
    const shared =
      project ??
      (await this.prisma.project.findFirst({ where: { id: projectId, deletedAt: null } }));
    if (shared) {
      const allowed =
        access === 'edit'
          ? await this.collectionAccess.canEditCollection(shared.collectionId, userId, [
              organizationId,
            ])
          : await this.collectionAccess.canViewCollection(shared.collectionId, userId, [
              organizationId,
            ]);
      if (allowed) return shared;
    }
    throw new ForbiddenException(`Access to project ${projectId} denied`);
  }

  async verifyProjectOwnership(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Project> {
    return this.verifyProjectAccess(projectId, organizationId, userId, 'edit');
  }

  // ──────────────── Milestone ────────────────

  async findAllMilestones(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Milestone[]> {
    await this.verifyProjectAccess(projectId, organizationId, userId, 'view');
    return this.prisma.milestone.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async searchMilestones(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Milestone[]> {
    await this.verifyProjectAccess(projectId, organizationId, userId, 'view');
    return this.prisma.milestone.findMany({
      where: {
        projectId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findMilestoneById(
    projectId: bigint,
    milestoneId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: ProjectAccess = 'view',
  ): Promise<Milestone> {
    await this.verifyProjectAccess(projectId, organizationId, userId, access);
    const milestone = await this.prisma.milestone.findFirst({
      where: { id: milestoneId, projectId },
    });
    if (!milestone) {
      throw new NotFoundException(`Milestone ${milestoneId} not found in project ${projectId}`);
    }
    return milestone;
  }

  async createMilestone(
    projectId: bigint,
    dto: CreateMilestoneDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Milestone> {
    await this.verifyProjectOwnership(projectId, organizationId, userId);
    const milestone = await this.prisma.milestone.create({
      data: {
        projectId,
        name: dto.name,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        status: coerceEnum(ProjectStatus, dto.status) ?? 'DRAFT',
        description: dto.description ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('milestone.create', userId, String(milestone.id));
    return milestone;
  }

  async updateMilestone(
    projectId: bigint,
    milestoneId: bigint,
    dto: UpdateMilestoneDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Milestone> {
    await this.findMilestoneById(projectId, milestoneId, organizationId, userId, 'edit');

    const milestone = await this.prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        name: dto.name,
        dueDate: resolveOptionalDate(dto.dueDate),
        status: coerceEnum(ProjectStatus, dto.status),
        description: dto.description,
      },
    });
    await this.recordActivity('milestone.update', userId, String(milestoneId));
    return milestone;
  }

  async deleteMilestone(
    projectId: bigint,
    milestoneId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findMilestoneById(projectId, milestoneId, organizationId, userId, 'edit');
    await this.prisma.milestone.delete({ where: { id: milestoneId } });
    await this.recordActivity('milestone.delete', userId, String(milestoneId));
  }

  // ──────────────── Experiment ────────────────

  async findAllExperiments(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ExperimentWithAssignee[]> {
    await this.verifyProjectAccess(projectId, organizationId, userId, 'view');
    const experiments = await this.prisma.experiment.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return this.enrichExperiments(experiments);
  }

  async searchExperiments(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<ExperimentWithAssignee[]> {
    await this.verifyProjectAccess(projectId, organizationId, userId, 'view');
    const experiments = await this.prisma.experiment.findMany({
      where: {
        projectId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
    return this.enrichExperiments(experiments);
  }

  async findExperimentById(
    projectId: bigint,
    experimentId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: ProjectAccess = 'view',
  ): Promise<ExperimentWithAssignee> {
    await this.verifyProjectAccess(projectId, organizationId, userId, access);
    const experiment = await this.prisma.experiment.findFirst({
      where: { id: experimentId, projectId },
    });
    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found in project ${projectId}`);
    }
    return this.enrichExperiment(experiment);
  }

  async createExperiment(
    projectId: bigint,
    dto: CreateExperimentDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ExperimentWithAssignee> {
    await this.verifyProjectOwnership(projectId, organizationId, userId);
    const createdExperiment = await this.prisma.experiment.create({
      data: {
        projectId,
        milestoneId: dto.milestoneId ? BigInt(dto.milestoneId) : null,
        name: dto.name,
        protocol: dto.protocol ?? null,
        status: coerceEnum(ProjectStatus, dto.status) ?? 'DRAFT',
        kanbanStatus: coerceEnum(KanbanStatus, dto.kanbanStatus) ?? 'TODO',
        assigneeId: dto.assigneeId ? BigInt(dto.assigneeId) : null,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('experiment.create', userId, String(createdExperiment.id));
    return this.enrichExperiment(createdExperiment);
  }

  async updateExperiment(
    projectId: bigint,
    experimentId: bigint,
    dto: UpdateExperimentDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ExperimentWithAssignee> {
    await this.findExperimentById(projectId, experimentId, organizationId, userId, 'edit');

    const experiment = await this.prisma.experiment.update({
      where: { id: experimentId },
      data: {
        milestoneId: resolveOptionalBigInt(dto.milestoneId),
        name: dto.name,
        protocol: dto.protocol,
        status: coerceEnum(ProjectStatus, dto.status),
        kanbanStatus: coerceEnum(KanbanStatus, dto.kanbanStatus),
        assigneeId: resolveOptionalBigInt(dto.assigneeId),
        startDate: resolveOptionalDate(dto.startDate),
        endDate: resolveOptionalDate(dto.endDate),
        notes: dto.notes,
      },
    });
    await this.recordActivity('experiment.update', userId, String(experimentId));
    return this.enrichExperiment(experiment);
  }

  async deleteExperiment(
    projectId: bigint,
    experimentId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findExperimentById(projectId, experimentId, organizationId, userId, 'edit');
    await this.prisma.experiment.delete({ where: { id: experimentId } });
    await this.recordActivity('experiment.delete', userId, String(experimentId));
  }

  // ──────────────── ProjectMember ────────────────

  async findAllMembers(
    projectId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ProjectMemberWithUser[]> {
    await this.verifyProjectAccess(projectId, organizationId, userId, 'view');
    return this.prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            avatarId: true,
          },
        },
      },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createMember(
    projectId: bigint,
    dto: CreateProjectMemberDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ProjectMemberWithUser> {
    await this.verifyProjectOwnership(projectId, organizationId, userId);
    const existing = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: BigInt(dto.userId) } },
    });
    if (existing) {
      throw new ConflictException(`User ${dto.userId} is already a member of project ${projectId}`);
    }
    const member = await this.prisma.projectMember.create({
      data: {
        projectId,
        userId: BigInt(dto.userId),
        role: coerceEnum(MemberRole, dto.role) ?? 'CONTRIBUTOR',
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            avatarId: true,
          },
        },
      },
    });
    await this.recordActivity('member.create', userId, String(member.id));
    return member;
  }

  async updateMember(
    projectId: bigint,
    memberId: bigint,
    dto: UpdateProjectMemberDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<ProjectMemberWithUser> {
    await this.verifyProjectOwnership(projectId, organizationId, userId);
    const member = await this.prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
    });
    if (!member) {
      throw new NotFoundException(`Member ${memberId} not found in project ${projectId}`);
    }
    const updatedMember = await this.prisma.projectMember.update({
      where: { id: memberId },
      data: { role: coerceEnum(MemberRole, dto.role) },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            avatarId: true,
          },
        },
      },
    });
    await this.recordActivity('member.update', userId, String(memberId));
    return updatedMember;
  }

  async deleteMember(
    projectId: bigint,
    memberId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.verifyProjectOwnership(projectId, organizationId, userId);
    const member = await this.prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
    });
    if (!member) {
      throw new NotFoundException(`Member ${memberId} not found in project ${projectId}`);
    }
    if (member.role === 'OWNER') {
      const ownerCount = await this.prisma.projectMember.count({
        where: { projectId, role: 'OWNER' },
      });
      if (ownerCount <= 1) {
        throw new ConflictException(`Cannot remove the last owner of the project`);
      }
    }
    await this.prisma.projectMember.delete({ where: { id: memberId } });
    await this.recordActivity('member.delete', userId, String(memberId));
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.project.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header = 'id,name,description,status,startDate,endDate,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.name),
        escapeCsvCell(e.description ?? ''),
        escapeCsvCell(e.status),
        e.startDate ? e.startDate.toISOString() : '',
        e.endDate ? e.endDate.toISOString() : '',
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
