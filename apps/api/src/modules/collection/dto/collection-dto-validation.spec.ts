import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { AddMemberDto } from './add-member.dto';
import { CreateCollectionDto } from './create-collection.dto';
import { UpdateCollectionDto } from './update-collection.dto';

// AgDR-0065 — pins the collection request-DTO validation contract through the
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

describe('Collection DTOs (Zod)', () => {
  describe('AddMemberDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(AddMemberDto, { userId: 1, role: 'EDITOR' })).resolves.toMatchObject({
        userId: 1,
        role: 'EDITOR',
      });
    });

    it('rejects a missing required field', async () => {
      await expect(run(AddMemberDto, { userId: 1 })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(AddMemberDto, { userId: 1, role: 'EDITOR', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a role outside the enum', async () => {
      await expect(run(AddMemberDto, { userId: 1, role: 'OWNER' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a non-numeric userId', async () => {
      await expect(run(AddMemberDto, { userId: '1', role: 'EDITOR' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateCollectionDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateCollectionDto, {
          name: 'My collection',
          moduleId: 'reference',
          visibility: 'PUBLIC',
          editPolicy: 'COLLABORATORS',
          forkable: true,
        }),
      ).resolves.toMatchObject({
        name: 'My collection',
        moduleId: 'reference',
      });
    });

    it('rejects a missing required field', async () => {
      await expect(run(CreateCollectionDto, { moduleId: 'reference' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateCollectionDto, {
          name: 'My collection',
          moduleId: 'reference',
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty name (min 1)', async () => {
      await expect(
        run(CreateCollectionDto, { name: '', moduleId: 'reference' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a visibility outside the enum', async () => {
      await expect(
        run(CreateCollectionDto, {
          name: 'My collection',
          moduleId: 'reference',
          visibility: 'SECRET',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('UpdateCollectionDto', () => {
    it('accepts a valid partial body', async () => {
      await expect(run(UpdateCollectionDto, { name: 'Renamed' })).resolves.toMatchObject({
        name: 'Renamed',
      });
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateCollectionDto, { name: 'Renamed', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a name > 255', async () => {
      await expect(run(UpdateCollectionDto, { name: 'a'.repeat(256) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
