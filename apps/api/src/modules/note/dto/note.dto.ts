import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { NoteColor } from '../../../common/enums';

export class NoteDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  content!: string | null;

  // Optional (not required-nullable): orval can't express `enum | null`, so a
  // nullable enum is best modelled as an absent/optional field for consumers.
  @ApiPropertyOptional({ enum: NoteColor })
  color!: string | null;

  @ApiProperty()
  pinned!: boolean;

  @ApiProperty({ type: [String] })
  tags!: string[];

  /** Absolute API path to the note's image, or null when none is attached. */
  @ApiProperty({ type: String, nullable: true })
  imageUrl!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
