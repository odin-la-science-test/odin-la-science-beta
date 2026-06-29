import { Controller, Get, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { FromDatePipe, ToDatePipe } from '../../common/validation/parse-optional-iso-date.pipe';
import { AuditEntryDto } from './dto/audit-entry.dto';
import { ExportedAuditEntryDto, InspectionExportDto } from './dto/inspection-export.dto';
import { ReadinessScoreDto } from './dto/readiness-score.dto';
import { InspectionService } from './inspection.service';

// Derive the row shapes from the service returns (AgDR-0067 layering: the
// controller never imports the Prisma client directly — no-controller-to-prisma).
type AuditRow = Awaited<ReturnType<InspectionService['auditReview']>>['content'][number];
type ExportRow = Awaited<ReturnType<InspectionService['exportBundle']>>['entries'][number];

// AgDR-LOCAL-0040 (#478) — inspection-evidence cross-cutting surface. This
// first slice is the org-scoped audit-review projection over the immutable
// AgDR-0136 log; the sealed export + readiness score follow.
@ApiTags('Inspection')
@ApiBearerAuth()
@Controller('inspection')
@UseGuards(JwtAuthGuard, DenyGuestGuard)
export class InspectionController {
  constructor(private readonly inspectionService: InspectionService) {}

  @Get('audit-review')
  @ApiOperation({
    summary: 'Org-scoped audit-review over the immutable AuditLog (AgDR-LOCAL-0040, #478)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiQuery({ name: 'actorType', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'targetType', required: false, type: String })
  @ApiQuery({
    name: 'from',
    required: false,
    type: String,
    description: 'ISO date-time lower bound',
  })
  @ApiQuery({ name: 'to', required: false, type: String, description: 'ISO date-time upper bound' })
  @ApiPageResponse(AuditEntryDto)
  async auditReview(
    @CurrentOrg() organizationId: bigint,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @Query('actorType') actorType?: string,
    @Query('action') action?: string,
    @Query('targetType') targetType?: string,
    @Query('from', FromDatePipe) from?: Date,
    @Query('to', ToDatePipe) to?: Date,
  ): Promise<Page<AuditEntryDto>> {
    const result = await this.inspectionService.auditReview(
      organizationId,
      {
        actorType,
        action,
        targetType,
        from,
        to,
      },
      page,
      size,
    );
    return toPage(
      result.content.map((r) => this.toDto(r)),
      {
        totalElements: result.totalElements,
        page,
        size,
      },
    );
  }

  @Post('export')
  @ApiOperation({
    summary:
      'Sealed, hash-chain-verifiable evidence bundle over the AuditLog (AgDR-LOCAL-0040, #478)',
  })
  @ApiQuery({ name: 'actorType', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'targetType', required: false, type: String })
  @ApiQuery({
    name: 'from',
    required: false,
    type: String,
    description: 'ISO date-time lower bound',
  })
  @ApiQuery({ name: 'to', required: false, type: String, description: 'ISO date-time upper bound' })
  @ApiResponse({ status: 201, type: InspectionExportDto })
  async export(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
    @Query('actorType') actorType?: string,
    @Query('action') action?: string,
    @Query('targetType') targetType?: string,
    @Query('from', FromDatePipe) from?: Date,
    @Query('to', ToDatePipe) to?: Date,
  ): Promise<InspectionExportDto> {
    const bundle = await this.inspectionService.exportBundle(organizationId, user.id, {
      actorType,
      action,
      targetType,
      from,
      to,
    });
    return {
      manifest: bundle.manifest,
      readiness: bundle.readiness,
      entries: bundle.entries.map((r) => this.toExportDto(r)),
    };
  }

  @Post('export/pdf')
  @ApiOperation({
    summary: 'Sealed evidence bundle rendered as a human-readable PDF (AgDR-LOCAL-0040, #478)',
  })
  @ApiQuery({ name: 'actorType', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'targetType', required: false, type: String })
  @ApiQuery({
    name: 'from',
    required: false,
    type: String,
    description: 'ISO date-time lower bound',
  })
  @ApiQuery({ name: 'to', required: false, type: String, description: 'ISO date-time upper bound' })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 201,
    description: 'application/pdf evidence document (non-cryptographic rendering)',
    content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
  })
  async exportPdf(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
    @Query('actorType') actorType?: string,
    @Query('action') action?: string,
    @Query('targetType') targetType?: string,
    @Query('from', FromDatePipe) from?: Date,
    @Query('to', ToDatePipe) to?: Date,
  ): Promise<StreamableFile> {
    const pdf = await this.inspectionService.renderPdf(organizationId, user.id, {
      actorType,
      action,
      targetType,
      from,
      to,
    });
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: 'attachment; filename="inspection-evidence-bundle.pdf"',
    });
  }

  @Post('export/c2pa')
  @ApiOperation({
    summary:
      'Sealed export emitted as a C2PA / ISO 22144 Content Credential — a signed SVG with the provenance manifest embedded, lab-as-origin, EU AI Act Art. 50 (AgDR-LOCAL-0040 decision-point #2, #487)',
  })
  @ApiQuery({ name: 'actorType', required: false, type: String })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'targetType', required: false, type: String })
  @ApiQuery({
    name: 'from',
    required: false,
    type: String,
    description: 'ISO date-time lower bound',
  })
  @ApiQuery({ name: 'to', required: false, type: String, description: 'ISO date-time upper bound' })
  @ApiProduces('image/svg+xml')
  @ApiResponse({
    status: 201,
    description:
      'image/svg+xml carrying an embedded C2PA Content Credential (interoperability skin — the durable root of trust stays the AgDR-0136 signed audit chain)',
    content: { 'image/svg+xml': { schema: { type: 'string', format: 'binary' } } },
  })
  async exportContentCredential(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
    @Query('actorType') actorType?: string,
    @Query('action') action?: string,
    @Query('targetType') targetType?: string,
    @Query('from', FromDatePipe) from?: Date,
    @Query('to', ToDatePipe) to?: Date,
  ): Promise<StreamableFile> {
    const { svg } = await this.inspectionService.renderContentCredential(organizationId, user.id, {
      actorType,
      action,
      targetType,
      from,
      to,
    });
    return new StreamableFile(svg, {
      type: 'image/svg+xml',
      disposition: 'attachment; filename="inspection-content-credential.svg"',
    });
  }

  @Get('readiness')
  @ApiOperation({
    summary: 'Always-on inspection-readiness score + per-clause breakdown (AgDR-LOCAL-0040, #478)',
  })
  @ApiResponse({ status: 200, type: ReadinessScoreDto })
  async readiness(@CurrentOrg() organizationId: bigint): Promise<ReadinessScoreDto> {
    return this.inspectionService.readiness(organizationId);
  }

  private toDto(row: AuditRow): AuditEntryDto {
    const dto = new AuditEntryDto();
    dto.id = Number(row.id);
    dto.occurredAt = row.occurredAt;
    dto.actorId = row.actorId === null ? null : Number(row.actorId);
    dto.actorType = row.actorType;
    dto.action = row.action;
    dto.targetType = row.targetType;
    dto.targetId = row.targetId;
    dto.payload = (row.payload ?? {}) as Record<string, unknown>;
    dto.ipAddress = row.ipAddress;
    return dto;
  }

  private toExportDto(row: ExportRow): ExportedAuditEntryDto {
    const dto = new ExportedAuditEntryDto();
    dto.id = Number(row.id);
    dto.occurredAt = row.occurredAt;
    dto.actorId = row.actorId === null ? null : Number(row.actorId);
    dto.actorType = row.actorType;
    dto.action = row.action;
    dto.targetType = row.targetType;
    dto.targetId = row.targetId;
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    dto.payload = payload;
    dto.ipAddress = row.ipAddress;
    dto.userAgent = row.userAgent;
    dto.prevHash = row.prevHash;
    dto.rowHash = row.rowHash;
    // EU AI Act Art. 50(2) explicit marking (AgDR-LOCAL-0040/0043): the canonical
    // machine-readable flag is the actorType=AI row; honour the payload flag too.
    dto.aiGenerated = row.actorType === 'AI' || payload.aiGenerated === true;
    return dto;
  }
}
