import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// AgDR-LOCAL-0040 (#478) — a single immutable AuditLog row projected for the
// org-scoped inspection audit-review. Read-only evidence; BigInt ids are
// serialized as Number (the project-wide DTO convention).
export class AuditEntryDto {
  @ApiProperty()
  id!: number;

  @ApiProperty({ type: Date })
  occurredAt!: Date;

  @ApiPropertyOptional({ type: Number, nullable: true })
  actorId!: number | null;

  // The AgDR-LOCAL-0043 human / AI / system discriminator (today also 'user' /
  // 'guest'); the review screen filters + columns by it.
  @ApiProperty({ description: 'Actor type: human | AI | system | user | guest' })
  actorType!: string;

  @ApiProperty()
  action!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  targetType!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  targetId!: string | null;

  @ApiProperty({ type: Object, description: 'Event detail payload (hash-chained)' })
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({ type: String, nullable: true })
  ipAddress!: string | null;
}
