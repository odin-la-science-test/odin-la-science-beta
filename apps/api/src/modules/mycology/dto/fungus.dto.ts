import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FungusApiCodeDto {
  @ApiProperty()
  gallery!: string;

  @ApiProperty()
  code!: string;
}

export class FungusDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  species!: string;

  @ApiPropertyOptional({
    enum: ['LEVURES', 'MOISISSURES', 'CHAMPIGNONS_FILAMENTEUX'],
  })
  type!: string | null;

  @ApiPropertyOptional({
    enum: [
      'PATHOGENES',
      'COMESTIBLES',
      'TOXIQUES',
      'MEDICINAUX',
      'FERMENTATION',
      'CULTURE',
      'DIAGNOSTIC',
    ],
  })
  category!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  habitat!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  morphology!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  optimalTemperature!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  maximalTemperature!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  applications!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  metabolism!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  pathogenicity!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  cultureMedium!: string | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  aerobic!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  dimorphic!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  encapsulated!: boolean | null;

  @ApiPropertyOptional({ type: Boolean, nullable: true })
  melaninProducer!: boolean | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  reproduction!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  toxins!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  allergens!: string | null;

  @ApiProperty({ type: [String] })
  secondaryMetabolites!: string[];

  @ApiProperty({ type: [String] })
  enzymes!: string[];

  @ApiProperty({ type: [String] })
  degradableSubstrates!: string[];

  @ApiProperty({ type: [String] })
  hosts!: string[];

  @ApiProperty({ type: [FungusApiCodeDto] })
  apiCodes!: FungusApiCodeDto[];

  // Set only on identification responses (profile match score, 0–100).
  @ApiPropertyOptional({ type: Number })
  confidenceScore?: number;
}
