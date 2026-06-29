import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateOosAlertDto } from './create-oos-alert.dto';
import { InvestigateOosAlertDto } from './investigate-oos-alert.dto';
import { ResolveOosAlertDto } from './resolve-oos-alert.dto';
import { UpdateOosAlertDto } from './update-oos-alert.dto';

// AgDR-0065 — pins the OOS-alert request-DTO validation contract (Zod): the
// required ISO detectedAt + numeric value on create, the required resolvedBy on
// resolve, and the all-optional investigate/update shapes.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('OosAlert DTOs (Zod)', () => {
  it('create accepts a valid body', async () => {
    const body = {
      sourceModule: 'cell-count',
      entityId: 4,
      parameter: 'pH',
      actualValue: 9.2,
      detectedAt: '2026-05-22T09:00:00.000Z',
    };
    await expect(run(CreateOosAlertDto, body)).resolves.toMatchObject(body);
  });

  it('create rejects a missing detection date', async () => {
    await expect(
      run(CreateOosAlertDto, {
        sourceModule: 'cell-count',
        entityId: 4,
        parameter: 'pH',
        actualValue: 9.2,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an unknown key', async () => {
    await expect(
      run(CreateOosAlertDto, {
        sourceModule: 'cell-count',
        entityId: 4,
        parameter: 'pH',
        actualValue: 9.2,
        detectedAt: '2026-05-22T09:00:00.000Z',
        nope: 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects a non-ISO detectedAt', async () => {
    await expect(
      run(CreateOosAlertDto, {
        sourceModule: 'cell-count',
        entityId: 4,
        parameter: 'pH',
        actualValue: 9.2,
        detectedAt: 'pas-une-date',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('resolve requires resolvedBy', async () => {
    await expect(run(ResolveOosAlertDto, { resolvedBy: 'Dr. X' })).resolves.toEqual({
      resolvedBy: 'Dr. X',
    });
    await expect(run(ResolveOosAlertDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('investigate accepts an empty body and rejects an unknown key', async () => {
    await expect(run(InvestigateOosAlertDto, {})).resolves.toEqual({});
    await expect(run(InvestigateOosAlertDto, { nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('update accepts a partial body and rejects an unknown key', async () => {
    await expect(run(UpdateOosAlertDto, { actualValue: 1.5 })).resolves.toEqual({
      actualValue: 1.5,
    });
    await expect(run(UpdateOosAlertDto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });
});
