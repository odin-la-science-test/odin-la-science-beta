import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateReservationDto } from './create-reservation.dto';
import { UpdateReservationDto } from './update-reservation.dto';

// AgDR-0065 — pins the reservation request-DTO validation contract through the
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

describe('Reservation DTOs (Zod)', () => {
  it('accepts a valid reservation', async () => {
    await expect(
      run(CreateReservationDto, {
        equipmentId: 7,
        startDate: '2026-05-22T09:00:00Z',
        endDate: '2026-05-22T17:00:00Z',
        purpose: 'PCR run',
        notes: 'careful',
        collectionId: 3,
      }),
    ).resolves.toMatchObject({ equipmentId: 7, purpose: 'PCR run' });
  });

  it('rejects a missing required equipmentId (create)', async () => {
    await expect(
      run(CreateReservationDto, {
        startDate: '2026-05-22',
        endDate: '2026-05-23',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an invalid startDate (create)', async () => {
    await expect(
      run(CreateReservationDto, {
        equipmentId: 7,
        startDate: 'not-a-date',
        endDate: '2026-05-23',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a reversed date range — endDate before startDate (create, #458)', async () => {
    await expect(
      run(CreateReservationDto, {
        equipmentId: 7,
        startDate: '2026-08-10T00:00:00Z',
        endDate: '2026-08-01T00:00:00Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a zero-length slot — endDate equal to startDate (create)', async () => {
    await expect(
      run(CreateReservationDto, {
        equipmentId: 7,
        startDate: '2026-08-10T09:00:00Z',
        endDate: '2026-08-10T09:00:00Z',
      }),
    ).resolves.toMatchObject({ equipmentId: 7 });
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(
      run(CreateReservationDto, {
        equipmentId: 7,
        startDate: '2026-05-22',
        endDate: '2026-05-23',
        nope: 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a partial update', async () => {
    await expect(run(UpdateReservationDto, { purpose: 'maintenance' })).resolves.toMatchObject({
      purpose: 'maintenance',
    });
  });

  it('rejects an invalid endDate (update)', async () => {
    await expect(run(UpdateReservationDto, { endDate: 'nope' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key on update (strictObject)', async () => {
    await expect(run(UpdateReservationDto, { purpose: 'x', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
