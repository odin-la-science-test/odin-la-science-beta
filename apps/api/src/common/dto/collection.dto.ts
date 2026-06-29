import { applyDecorators, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiProperty, getSchemaPath } from '@nestjs/swagger';

/**
 * Canonical non-paginated collection envelope — AgDR-0076.
 *
 * Zalando #110 forbids top-level arrays (a list endpoint MUST return a JSON
 * object, so the response can grow `meta`/`links` later without a breaking
 * change). Paginated lists use {@link Page} (`{ data, meta, links }`); list
 * endpoints that return every item for the caller use this lighter
 * `{ data, meta: { total } }` envelope — no pagination links, just the count.
 */
export class CollectionMetaDto {
  @ApiProperty({ description: 'Total number of items in the collection' })
  total!: number;
}

export interface Collection<T> {
  data: T[];
  meta: CollectionMetaDto;
}

/** Wrap a fully-materialised list in the non-paginated collection envelope. */
export function toCollection<T>(data: T[]): Collection<T> {
  return { data, meta: { total: data.length } };
}

/**
 * Swagger decorator describing a `{ data: Model[], meta }` 200 response, so the
 * generated OpenAPI (and orval client) is properly typed.
 */
export const ApiCollectionResponse = <TModel extends Type<unknown>>(
  model: TModel,
): ReturnType<typeof applyDecorators> =>
  applyDecorators(
    ApiExtraModels(CollectionMetaDto, model),
    ApiOkResponse({
      schema: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: { type: 'array', items: { $ref: getSchemaPath(model) } },
          meta: { $ref: getSchemaPath(CollectionMetaDto) },
        },
      },
    }),
  );
