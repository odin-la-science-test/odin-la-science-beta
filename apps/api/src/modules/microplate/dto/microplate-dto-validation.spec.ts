import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateMicroPlateDto } from './create-micro-plate.dto';
import { CreateWellDto } from './create-well.dto';

// AgDR-0065 — pins the microplate request-DTO validation contract (Zod):
// required name/format/row, the integer column, max-length strings, and the
// strictObject unknown-key rejection.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Microplate DTOs (Zod)', () => {
  describe('CreateMicroPlateDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateMicroPlateDto, { name: 'Plaque 1', format: '96' }),
      ).resolves.toMatchObject({ name: 'Plaque 1', format: '96' });
    });

    it('rejects a missing required field (format)', async () => {
      await expect(run(CreateMicroPlateDto, { name: 'Plaque 1' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateMicroPlateDto, { name: 'Plaque 1', format: '96', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a format over its max length (20)', async () => {
      await expect(
        run(CreateMicroPlateDto, { name: 'Plaque 1', format: 'x'.repeat(21) }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateWellDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateWellDto, { row: 'A', column: 1, viability: 95.5 }),
      ).resolves.toMatchObject({ row: 'A', column: 1 });
    });

    it('rejects a missing required field (row)', async () => {
      await expect(run(CreateWellDto, { column: 1 })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-integer column', async () => {
      await expect(run(CreateWellDto, { row: 'A', column: 1.5 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateWellDto, { row: 'A', column: 1, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
