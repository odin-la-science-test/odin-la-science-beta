import { ApiProperty } from '@nestjs/swagger';

// AgDR-LOCAL-0040 (#478) — the always-on inspection-readiness heuristic. Each
// axis maps to accreditation clause clusters (COFRAC SH REF 02 / ISO 15189 /
// 21 CFR Part 11 / ALCOA+). Trip-wire: this is an INTERNAL readiness heuristic,
// NOT an assertion of accreditation — `disclaimer` says so and the UI must too.

export class ReadinessAxisDto {
  @ApiProperty()
  key!: string;

  @ApiProperty()
  label!: string;

  @ApiProperty({
    description: 'pass | partial | fail | not_measured',
  })
  status!: string;

  @ApiProperty({ type: Number, nullable: true, description: '0-100, or null when not measured' })
  score!: number | null;

  @ApiProperty({ type: [String], description: 'Mapped accreditation clause references' })
  clauseRefs!: string[];

  @ApiProperty()
  detail!: string;
}

export class ReadinessScoreDto {
  @ApiProperty({ description: '0-100 weighted mean of the MEASURED axes' })
  score!: number;

  @ApiProperty({ type: Date })
  computedAt!: Date;

  @ApiProperty({ type: [ReadinessAxisDto] })
  axes!: ReadinessAxisDto[];

  @ApiProperty({
    description: 'Mandatory non-certification disclaimer (AgDR-LOCAL-0040 over-claim trip-wire)',
  })
  disclaimer!: string;
}
