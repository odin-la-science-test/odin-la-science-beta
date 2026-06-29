import { ApiProperty } from '@nestjs/swagger';

/**
 * AgDR-LOCAL-0032 — one Activity (audit-trail) entry projected from the AuditLog
 * (AgDR-0136). The who-did-what trail of an entity; distinct from the AgDR-0197
 * "History" (undo/redo + version browser).
 */
export class ActivityDto {
  @ApiProperty()
  id!: number;

  @ApiProperty({ description: 'Dotted action, e.g. "note.delete"' })
  action!: string;

  @ApiProperty({ type: String, nullable: true })
  entityType!: string | null;

  @ApiProperty({ type: String, nullable: true })
  entityId!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  actorId!: number | null;

  @ApiProperty()
  occurredAt!: Date;
}
