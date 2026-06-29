import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { UpdateProgressDto } from './update-progress.dto';

// AgDR-0065 — pins the progress snapshot DTO (int>=0, record<string,number>,
// string arrays, required-nullable lastVisitDate).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

const valid = {
  streak: 3,
  lastVisitDate: '2026-05-22',
  entitiesCreated: 10,
  identificationsRun: 2,
  entitiesByModule: { contact: 4, note: 6 },
  modulesVisited: ['contact', 'note'],
  unlockedBadges: ['first-entry'],
};

describe('UpdateProgressDto (Zod)', () => {
  it('accepts a valid complete snapshot', async () => {
    await expect(run(UpdateProgressDto, valid)).resolves.toEqual(valid);
  });

  it('accepts lastVisitDate null', async () => {
    await expect(run(UpdateProgressDto, { ...valid, lastVisitDate: null })).resolves.toMatchObject({
      lastVisitDate: null,
    });
  });

  it('accepts an ISO datetime lastVisitDate', async () => {
    await expect(
      run(UpdateProgressDto, { ...valid, lastVisitDate: '2026-05-22T10:30:00Z' }),
    ).resolves.toMatchObject({ lastVisitDate: '2026-05-22T10:30:00Z' });
  });

  // #729 — the service feeds lastVisitDate to `new Date(...)`; an unparseable
  // string became an Invalid Date written to Postgres → 500. Reject it at the edge.
  it('rejects an unparseable lastVisitDate (#729)', async () => {
    await expect(
      run(UpdateProgressDto, { ...valid, lastVisitDate: 'not-a-date' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a negative streak', async () => {
    await expect(run(UpdateProgressDto, { ...valid, streak: -1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects entitiesByModule with a non-numeric value', async () => {
    await expect(
      run(UpdateProgressDto, {
        ...valid,
        entitiesByModule: { contact: 'beaucoup' },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a missing required field', async () => {
    const { streak: _omit, ...withoutStreak } = valid;
    await expect(run(UpdateProgressDto, withoutStreak)).rejects.toBeInstanceOf(BadRequestException);
  });
});
