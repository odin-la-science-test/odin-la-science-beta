import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateInventoryItemDto } from './create-inventory-item.dto';
import { UpdateInventoryItemDto } from './update-inventory-item.dto';

// AgDR-0065 — pins the inventory request-DTO validation contract (Zod).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Inventory DTOs (Zod)', () => {
  it('create accepts name + type (rest optional)', async () => {
    await expect(
      run(CreateInventoryItemDto, { name: 'Tubes', type: 'consommable' }),
    ).resolves.toEqual({ name: 'Tubes', type: 'consommable' });
  });

  it('create rejects missing name', async () => {
    await expect(run(CreateInventoryItemDto, { type: 'consommable' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('create rejects name > 255', async () => {
    await expect(
      run(CreateInventoryItemDto, { name: 'a'.repeat(256), type: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects a non-ISO expirationDate', async () => {
    await expect(
      run(CreateInventoryItemDto, {
        name: 'x',
        type: 'y',
        expirationDate: 'nope',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update accepts a partial body and nullable fields', async () => {
    await expect(run(UpdateInventoryItemDto, { unit: null, minQuantity: null })).resolves.toEqual({
      unit: null,
      minQuantity: null,
    });
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(
      run(CreateInventoryItemDto, { name: 'x', type: 'y', nope: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
