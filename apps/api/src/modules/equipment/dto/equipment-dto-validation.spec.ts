import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { EquipmentStatus } from '../../../common/enums';
import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateEquipmentDto } from './create-equipment.dto';
import { UpdateEquipmentDto } from './update-equipment.dto';

// AgDR-0065 — pins the equipment request-DTO validation contract (Zod), incl. the
// canonical EquipmentStatus enum (common/enums, re-exported from Prisma).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Equipment DTOs (Zod)', () => {
  it('create accepts name alone', async () => {
    await expect(run(CreateEquipmentDto, { name: 'Microscope' })).resolves.toEqual({
      name: 'Microscope',
    });
  });

  it('create rejects a missing name', async () => {
    await expect(run(CreateEquipmentDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create accepts a valid status (native enum)', async () => {
    await expect(
      run(CreateEquipmentDto, {
        name: 'x',
        status: EquipmentStatus.MAINTENANCE,
      }),
    ).resolves.toMatchObject({ status: 'MAINTENANCE' });
  });

  it('create rejects a status outside the enum', async () => {
    await expect(run(CreateEquipmentDto, { name: 'x', status: 'BROKEN' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('update accepts status + nullable fields', async () => {
    await expect(
      run(UpdateEquipmentDto, {
        status: EquipmentStatus.OUT_OF_SERVICE,
        locationId: null,
        notes: null,
      }),
    ).resolves.toEqual({
      status: 'OUT_OF_SERVICE',
      locationId: null,
      notes: null,
    });
  });

  it('rejects an unknown key', async () => {
    await expect(run(CreateEquipmentDto, { name: 'x', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('create rejects a fractional locationId — would 500 on BigInt() (#778)', async () => {
    await expect(run(CreateEquipmentDto, { name: 'x', locationId: 1.5 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('update rejects a fractional collectionId — would 500 on BigInt() (#778)', async () => {
    await expect(run(UpdateEquipmentDto, { collectionId: 2.5 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
