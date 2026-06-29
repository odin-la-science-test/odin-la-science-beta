import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateNotebookDto } from './create-notebook.dto';

// AgDR-0065 — pins the create-notebook request-DTO validation contract through
// the production AppValidationPipe after the class-validator → Zod migration.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Notebook (create) DTO (Zod)', () => {
  it('accepts a valid notebook', async () => {
    await expect(
      run(CreateNotebookDto, {
        name: 'Cahier de manip',
        description: 'Suivi journalier',
        collectionId: 2,
      }),
    ).resolves.toMatchObject({ name: 'Cahier de manip' });
  });

  it('rejects a missing required name', async () => {
    await expect(run(CreateNotebookDto, { description: 'no name' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an empty name', async () => {
    await expect(run(CreateNotebookDto, { name: '' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a name > 255', async () => {
    await expect(run(CreateNotebookDto, { name: 'a'.repeat(256) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(run(CreateNotebookDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
