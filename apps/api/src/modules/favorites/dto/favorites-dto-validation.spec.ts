import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { AddFavoriteDto } from './add-favorite.dto';

// AgDR-0065 — pins the favorites request-DTO validation contract through the
// production AppValidationPipe after the class-validator → Zod migration.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Favorites DTOs (Zod)', () => {
  it('accepts a valid favorite', async () => {
    await expect(
      run(AddFavoriteDto, { entityType: 'bacterium', entityId: 42 }),
    ).resolves.toMatchObject({ entityType: 'bacterium', entityId: 42 });
  });

  it('rejects a missing required entityType', async () => {
    await expect(run(AddFavoriteDto, { entityId: 42 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a non-integer entityId', async () => {
    await expect(run(AddFavoriteDto, { entityType: 'note', entityId: 1.5 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  // #739 — create must agree with DELETE /favorites/:entityType/:entityId (IdPipe,
  // min 1): a favorite created with entityId <= 0 was un-deletable (orphan).
  it('rejects entityId 0 (#739 — create/delete must agree)', async () => {
    await expect(run(AddFavoriteDto, { entityType: 'note', entityId: 0 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a negative entityId (#739)', async () => {
    await expect(run(AddFavoriteDto, { entityType: 'note', entityId: -1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an empty entityType', async () => {
    await expect(run(AddFavoriteDto, { entityType: '', entityId: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(
      run(AddFavoriteDto, { entityType: 'note', entityId: 1, nope: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  // AgDR-LOCAL-0008: the morph map is a lowercase-kebab allow-list. The legacy
  // PascalCase Prisma-model name ('Contact') is NOT a registered slug ('contact'
  // is) and must be rejected by entityTypeSchema.
  it('rejects a PascalCase Prisma-model-name slug (LOCAL-0008)', async () => {
    await expect(
      run(AddFavoriteDto, { entityType: 'Contact', entityId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
