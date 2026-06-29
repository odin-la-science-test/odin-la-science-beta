import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { BiblioReference } from '@prisma/client';

export class ReferenceDto {
  static from(ref: BiblioReference): ReferenceDto {
    const dto = new ReferenceDto();
    dto.id = Number(ref.id);
    dto.title = ref.title;
    dto.authors = ref.authors;
    dto.journal = ref.journal;
    dto.year = ref.year;
    dto.doi = ref.doi;
    dto.abstractText = ref.abstractText;
    dto.type = ref.type;
    dto.tags = ref.tags;
    dto.pdfUrl = ref.pdfUrl;
    dto.notes = ref.notes;
    dto.collectionId = ref.collectionId ? Number(ref.collectionId) : null;
    dto.ownerId = Number(ref.ownerId);
    dto.deletedAt = ref.deletedAt;
    dto.createdAt = ref.createdAt;
    dto.updatedAt = ref.updatedAt;
    return dto;
  }

  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  authors!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  journal!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  year!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  doi!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  abstractText!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  type!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  tags!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  pdfUrl!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty()
  ownerId!: number;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
