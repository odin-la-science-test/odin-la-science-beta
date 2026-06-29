import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiCodeDto {
  @ApiProperty()
  gallery!: string;

  @ApiProperty()
  code!: string;
}

export class BacteriumDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  species!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  strain!: string | null;

  @ApiPropertyOptional({ enum: ['POSITIVE', 'NEGATIVE', 'VARIABLE'] })
  gram!: string | null;

  @ApiPropertyOptional({ enum: ['COCCI', 'BACILLI', 'SPIRAL', 'COCCOBACILLI'] })
  morpho!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  genomeSize!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  mlst!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  pathogenicity!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  habitat!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  maldiProfile!: string | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  catalase!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  oxydase!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  coagulase!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  lactose!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  indole!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  mannitol!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  mobilite!: boolean | null;

  @ApiPropertyOptional({ enum: ['ALPHA', 'BETA', 'GAMMA'] })
  hemolyse!: string | null;

  @ApiProperty({ type: [String] })
  plasmids!: string[];

  @ApiProperty({ type: [Number] })
  snpSignature!: number[];

  @ApiProperty({ type: [String] })
  resistanceGenes!: string[];

  @ApiProperty({ type: [String] })
  virulenceFactors!: string[];

  @ApiProperty({ type: [ApiCodeDto] })
  apiCodes!: ApiCodeDto[];

  // Set only on identification responses (profile match score, 0–100).
  @ApiPropertyOptional({ type: Number })
  confidenceScore?: number;
}
