import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PageLinksDto, PageMetaDto } from '../../../common/dto/page.dto';

export class WatchAlertDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: [String] })
  keywords!: string[];

  @ApiProperty({ type: [String] })
  sources!: string[];

  @ApiProperty({ enum: ['DAILY', 'WEEKLY'] })
  frequency!: string;

  @ApiPropertyOptional({ type: Date, nullable: true })
  lastRunAt!: Date | null;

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

// AgDR-0076 — paginated collection envelope `{ data, meta, links }` (JSON:API).
// `findAll`/`search` return a page, not a bare array; modelling it makes the
// contract truthful so orval types the response correctly.
export class PagedWatchAlertsDto {
  @ApiProperty({ type: [WatchAlertDto] })
  data!: WatchAlertDto[];

  @ApiProperty({ type: PageMetaDto })
  meta!: PageMetaDto;

  @ApiProperty({ type: PageLinksDto })
  links!: PageLinksDto;
}
