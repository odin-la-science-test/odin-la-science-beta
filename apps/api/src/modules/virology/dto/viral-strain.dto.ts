import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ViralGenomeComposition, ViralRank } from '../../../generated/prisma/client';

/**
 * A ViroDB reference virus strain flattened with its derived ICTV taxon
 * (AgDR-LOCAL-0044). Flat shape (the taxon rank chain hoisted onto the strain)
 * mirrors the Bacterium/Fungus reference-DTO precedent — viruses carry no
 * biochemical identification (no API codes), so the entity is the strain + its
 * classification. `genomeComposition` is the Baltimore group; null where ViroDB
 * did not carry Baltimore-level resolution.
 */
export class ViralStrainDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  externalId!: string;

  @ApiProperty()
  strainName!: string;

  @ApiProperty()
  scientificName!: string;

  @ApiPropertyOptional({ enum: ViralRank })
  rank!: ViralRank | null;

  @ApiPropertyOptional({ enum: ViralGenomeComposition })
  genomeComposition!: ViralGenomeComposition | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  realm!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  kingdom!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  phylum!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  class!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  order!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  family!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  genus!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  species!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  vector!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  segmentCount!: number | null;

  @ApiProperty({ type: [String] })
  hostRange!: string[];

  @ApiProperty({ type: [String] })
  genbankAccessions!: string[];

  @ApiProperty({ type: [String] })
  pdbStructureIds!: string[];

  @ApiProperty({ type: [String] })
  uniprotAccessions!: string[];
}
