import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateStorageLocationDto } from './create-storage-location.dto';
import { UpdateStorageLocationDto } from './update-storage-location.dto';

// AgDR-0065 — pins the storage-location request-DTO validation contract (Zod).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('StorageLocation DTOs (Zod)', () => {
  it('create accepts name + type', async () => {
    await expect(
      run(CreateStorageLocationDto, {
        name: 'Congélateur',
        type: 'Congelateur',
      }),
    ).resolves.toEqual({ name: 'Congélateur', type: 'Congelateur' });
  });

  it('create rejects missing type', async () => {
    await expect(run(CreateStorageLocationDto, { name: 'x' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('update accepts temperature null', async () => {
    await expect(run(UpdateStorageLocationDto, { temperature: null })).resolves.toEqual({
      temperature: null,
    });
  });

  it('rejects an unknown key', async () => {
    await expect(
      run(CreateStorageLocationDto, { name: 'x', type: 'y', nope: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
