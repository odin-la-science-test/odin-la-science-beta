import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateReferenceDto } from './create-reference.dto';
import { CreateReferenceCollectionDto } from './create-reference-collection.dto';

// AgDR-0065 — pins the reference request-DTO validation contract through the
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

describe('Reference DTOs (Zod)', () => {
  describe('CreateReferenceDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateReferenceDto, {
          title: 'A paper',
          authors: 'Doe, J.',
          journal: 'Nature',
          year: 2020,
          doi: '10.1000/xyz',
          type: 'article',
          tags: 'a,b',
          collectionId: 3,
        }),
      ).resolves.toMatchObject({ title: 'A paper', year: 2020 });
    });

    it('coerces an array tags field to a comma-joined string', async () => {
      await expect(
        run(CreateReferenceDto, { title: 'A paper', tags: ['a', 'b'] }),
      ).resolves.toMatchObject({ title: 'A paper', tags: 'a,b' });
    });

    it('rejects a missing required field', async () => {
      await expect(run(CreateReferenceDto, { authors: 'Doe, J.' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateReferenceDto, { title: 'A paper', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a title > 500', async () => {
      await expect(run(CreateReferenceDto, { title: 'a'.repeat(501) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a non-integer year', async () => {
      await expect(
        run(CreateReferenceDto, { title: 'A paper', year: 2020.5 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateReferenceCollectionDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(CreateReferenceCollectionDto, { name: 'My refs' })).resolves.toMatchObject({
        name: 'My refs',
      });
    });

    it('rejects a missing required field', async () => {
      await expect(run(CreateReferenceCollectionDto, {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateReferenceCollectionDto, { name: 'My refs', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty name (min 1)', async () => {
      await expect(run(CreateReferenceCollectionDto, { name: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
