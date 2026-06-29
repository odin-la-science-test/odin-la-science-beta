import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateArchiveEntryDto } from './create-archive.dto';
import { UpdateArchiveEntryDto } from './update-archive.dto';

// AgDR-0065 — pins the archive request-DTO validation contract (Zod), incl. the
// @Transform tags (array -> comma-joined string) reproduced via z.preprocess.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Archive DTOs (Zod)', () => {
  it('create accepts a valid body', async () => {
    await expect(
      run(CreateArchiveEntryDto, {
        sourceModule: 'bacteriology',
        entityId: 7,
        entityType: 'Bacterium',
        entitySnapshot: '{"id":7}',
      }),
    ).resolves.toMatchObject({
      sourceModule: 'bacteriology',
      entityId: 7,
      entityType: 'Bacterium',
      entitySnapshot: '{"id":7}',
    });
  });

  it('create rejects a missing required field (entitySnapshot)', async () => {
    await expect(
      run(CreateArchiveEntryDto, {
        sourceModule: 'bacteriology',
        entityId: 7,
        entityType: 'Bacterium',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an unknown key', async () => {
    await expect(
      run(CreateArchiveEntryDto, {
        sourceModule: 'bacteriology',
        entityId: 7,
        entityType: 'Bacterium',
        entitySnapshot: '{}',
        nope: 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create joins a tags array into a string (preprocess)', async () => {
    await expect(
      run(CreateArchiveEntryDto, {
        sourceModule: 'm',
        entityId: 1,
        entityType: 't',
        entitySnapshot: '{}',
        tags: ['a', 'b'],
      }),
    ).resolves.toMatchObject({ tags: 'a,b' });
  });

  it('create rejects a fractional entityId — would 500 on BigInt() (#779)', async () => {
    await expect(
      run(CreateArchiveEntryDto, {
        sourceModule: 'bacteriology',
        entityId: 1.5,
        entityType: 'Bacterium',
        entitySnapshot: '{}',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update accepts a partial body and rejects an unknown key', async () => {
    await expect(run(UpdateArchiveEntryDto, { notes: 'maj' })).resolves.toEqual({ notes: 'maj' });
    await expect(run(UpdateArchiveEntryDto, { nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
