import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProgressDto {
  @ApiProperty()
  streak!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  lastVisitDate!: string | null;

  @ApiProperty()
  entitiesCreated!: number;

  @ApiProperty()
  identificationsRun!: number;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  entitiesByModule!: Record<string, number>;

  @ApiProperty({ type: [String] })
  modulesVisited!: string[];

  @ApiProperty({ type: [String] })
  unlockedBadges!: string[];
}
