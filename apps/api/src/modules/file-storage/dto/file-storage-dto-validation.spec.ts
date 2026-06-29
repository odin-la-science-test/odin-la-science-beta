import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { UpdateFileDto } from './update-file.dto';

// AgDR-0065 — pins the file-storage request-DTO validation contract through the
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

describe('File-storage DTOs (Zod)', () => {
  it('accepts an empty body (all fields optional)', async () => {
    await expect(run(UpdateFileDto, {})).resolves.toEqual({});
  });

  it('accepts a valid file update', async () => {
    await expect(
      run(UpdateFileDto, {
        name: 'rapport.pdf',
        path: '/docs/rapport.pdf',
        description: 'final',
      }),
    ).resolves.toMatchObject({ name: 'rapport.pdf' });
  });

  it('rejects a non-string name', async () => {
    await expect(run(UpdateFileDto, { name: 42 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a name > 255', async () => {
    await expect(run(UpdateFileDto, { name: 'a'.repeat(256) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(run(UpdateFileDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
