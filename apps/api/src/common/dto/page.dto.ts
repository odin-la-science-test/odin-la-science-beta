import { applyDecorators, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiProperty, getSchemaPath } from '@nestjs/swagger';

/**
 * Canonical paginated collection envelope — AgDR-0076 (JSON:API-style
 * `{ data, meta, links }`). Replaces the legacy Spring Data Page shape
 * `{ content, totalElements, page, size }`.
 */
export class PageMetaDto {
  @ApiProperty({ description: 'Total number of items across all pages' })
  totalElements!: number;

  @ApiProperty({ description: 'Current page index (0-based)' })
  page!: number;

  @ApiProperty({ description: 'Page size (items per page)' })
  size!: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages!: number;
}

export class PageLinksDto {
  @ApiProperty({ type: String, nullable: true, description: 'Current page' })
  self!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Next page, if any',
  })
  next!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Previous page, if any',
  })
  prev!: string | null;
}

export interface Page<T> {
  data: T[];
  meta: PageMetaDto;
  links: PageLinksDto;
}

/**
 * Build the canonical page envelope from a slice + counts. `links` are
 * relative query strings (`?page=N&size=M`) or null — sufficient for clients
 * that navigate by page/size, and standards-shaped per AgDR-0076.
 */
export function toPage<T>(
  data: T[],
  opts: { totalElements: number; page: number; size: number },
): Page<T> {
  const { totalElements, page, size } = opts;
  const totalPages = size > 0 ? Math.max(1, Math.ceil(totalElements / size)) : 1;
  const q = (p: number): string => `?page=${p}&size=${size}`;
  return {
    data,
    meta: { totalElements, page, size, totalPages },
    links: {
      self: q(page),
      next: page + 1 < totalPages ? q(page + 1) : null,
      prev: page > 0 ? q(page - 1) : null,
    },
  };
}

/**
 * Swagger decorator describing a `{ data: Model[], meta, links }` 200 response,
 * so the generated OpenAPI (and orval client) is properly typed.
 */
export const ApiPageResponse = <TModel extends Type<unknown>>(
  model: TModel,
): ReturnType<typeof applyDecorators> =>
  applyDecorators(
    ApiExtraModels(PageMetaDto, PageLinksDto, model),
    ApiOkResponse({
      schema: {
        type: 'object',
        required: ['data', 'meta', 'links'],
        properties: {
          data: { type: 'array', items: { $ref: getSchemaPath(model) } },
          meta: { $ref: getSchemaPath(PageMetaDto) },
          links: { $ref: getSchemaPath(PageLinksDto) },
        },
      },
    }),
  );
