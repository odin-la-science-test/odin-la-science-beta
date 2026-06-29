import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateCellCultureDto } from './create-cell-culture.dto';
import { CreateCryoSampleDto } from './create-cryo-sample.dto';
import { CreateMediumChangeDto } from './create-medium-change.dto';
import { CreatePassageDto } from './create-passage.dto';

// AgDR-0065 — pins the cell-culture request-DTO validation contract (Zod):
// required name/date fields, the status enum, int passage numbers, and the
// strictObject unknown-key rejection across all four create DTOs.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CellCulture DTOs (Zod)', () => {
  describe('CreateCellCultureDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateCellCultureDto, {
          name: 'Lignee A',
          status: 'ACTIVE',
          passageNumber: 3,
          confluencePercent: 80.5,
        }),
      ).resolves.toMatchObject({ name: 'Lignee A', status: 'ACTIVE' });
    });

    it('rejects a missing required field (name)', async () => {
      await expect(run(CreateCellCultureDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateCellCultureDto, { name: 'Lignee A', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a status outside the enum', async () => {
      await expect(
        run(CreateCellCultureDto, { name: 'Lignee A', status: 'UNKNOWN' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-integer passageNumber', async () => {
      await expect(
        run(CreateCellCultureDto, { name: 'Lignee A', passageNumber: 2.5 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateCryoSampleDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateCryoSampleDto, {
          frozenAt: '2026-05-22T09:00:00.000Z',
          viability: 92.3,
        }),
      ).resolves.toMatchObject({ frozenAt: '2026-05-22T09:00:00.000Z' });
    });

    it('rejects a missing required frozenAt', async () => {
      await expect(run(CreateCryoSampleDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-ISO frozenAt', async () => {
      await expect(run(CreateCryoSampleDto, { frozenAt: 'hier' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateCryoSampleDto, {
          frozenAt: '2026-05-22T09:00:00.000Z',
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateMediumChangeDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateMediumChangeDto, {
          changedAt: '2026-05-22',
          mediumType: 'DMEM',
          volume: 10,
        }),
      ).resolves.toMatchObject({ mediumType: 'DMEM' });
    });

    it('rejects a missing required changedAt', async () => {
      await expect(run(CreateMediumChangeDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateMediumChangeDto, { changedAt: '2026-05-22', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreatePassageDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreatePassageDto, {
          passageNumber: 4,
          date: '2026-05-22T09:00:00.000Z',
          splitRatio: '1:3',
        }),
      ).resolves.toMatchObject({ passageNumber: 4, splitRatio: '1:3' });
    });

    it('rejects a missing required field (date)', async () => {
      await expect(run(CreatePassageDto, { passageNumber: 4 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a passageNumber below the minimum (1)', async () => {
      await expect(
        run(CreatePassageDto, {
          passageNumber: 0,
          date: '2026-05-22T09:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreatePassageDto, {
          passageNumber: 4,
          date: '2026-05-22T09:00:00.000Z',
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
