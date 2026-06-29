import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateCellCountDto } from './create-cell-count.dto';
import { UpdateCellCountDto } from './update-cell-count.dto';

// AgDR-0065 — pins the cell-count request-DTO validation contract (Zod): int vs
// number fields, the chamberType enum, and the required ISO date on create.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CellCount DTOs (Zod)', () => {
  it('accepts date + valid fields', async () => {
    const body = {
      date: '2026-05-22T09:00:00.000Z',
      totalWbc: 5000,
      erythrocytes: 4500000,
      volume: 4.5,
      chamberType: 'MALASSEZ' as const,
    };
    await expect(run(CreateCellCountDto, body)).resolves.toEqual(body);
  });

  it('rejects a missing date (required on create)', async () => {
    await expect(run(CreateCellCountDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a non-integer @IsInt field (totalWbc)', async () => {
    await expect(
      run(CreateCellCountDto, {
        date: '2026-05-22T09:00:00.000Z',
        totalWbc: 5.5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a float on a decimal field (volume)', async () => {
    await expect(
      run(CreateCellCountDto, {
        date: '2026-05-22T09:00:00.000Z',
        volume: 4.5,
      }),
    ).resolves.toMatchObject({ volume: 4.5 });
  });

  it('rejects a float on a BigInt field (erythrocytes) — would 500 on BigInt()', async () => {
    await expect(
      run(CreateCellCountDto, {
        date: '2026-05-22T09:00:00.000Z',
        erythrocytes: 4.5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a chamberType outside the enum', async () => {
    await expect(
      run(CreateCellCountDto, {
        date: '2026-05-22T09:00:00.000Z',
        chamberType: 'NEUBAUER',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update: optional date, rejects an unknown key', async () => {
    await expect(run(UpdateCellCountDto, { totalWbc: 10 })).resolves.toEqual({
      totalWbc: 10,
    });
    await expect(run(UpdateCellCountDto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update rejects a float on a BigInt field (erythrocytes) — would 500 on BigInt() (#781)', async () => {
    await expect(run(UpdateCellCountDto, { erythrocytes: 4.5 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
