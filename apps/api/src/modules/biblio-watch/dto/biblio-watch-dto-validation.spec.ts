import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateWatchAlertDto } from './create-watch-alert.dto';

// AgDR-0065 — pins the watch-alert DTO (non-empty keyword array, optional sources).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CreateWatchAlertDto (Zod)', () => {
  it('accepts name + non-empty keywords', async () => {
    await expect(
      run(CreateWatchAlertDto, { name: 'Veille', keywords: ['CRISPR'] }),
    ).resolves.toMatchObject({ name: 'Veille', keywords: ['CRISPR'] });
  });

  it('rejects an empty keywords array (ArrayNotEmpty -> min 1)', async () => {
    await expect(run(CreateWatchAlertDto, { name: 'x', keywords: [] })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a missing name', async () => {
    await expect(run(CreateWatchAlertDto, { keywords: ['x'] })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a frequency value outside the enum', async () => {
    await expect(
      run(CreateWatchAlertDto, {
        name: 'x',
        keywords: ['y'],
        frequency: 'HOURLY',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown key', async () => {
    await expect(
      run(CreateWatchAlertDto, { name: 'x', keywords: ['y'], nope: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
