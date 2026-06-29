import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateSupplierDto } from './create-supplier.dto';
import { CreateSupplierContactDto } from './create-supplier-contact.dto';

// AgDR-0065 — pins the supplier request-DTO validation contract (Zod).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Supplier DTOs (Zod)', () => {
  it('create accepts name alone', async () => {
    await expect(run(CreateSupplierDto, { name: 'Sigma' })).resolves.toEqual({
      name: 'Sigma',
    });
  });

  it('create rejects missing name', async () => {
    await expect(run(CreateSupplierDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an invalid email', async () => {
    await expect(run(CreateSupplierDto, { name: 'x', email: 'nope' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('contact accepts an empty body (all optional) and rejects an invalid email', async () => {
    await expect(run(CreateSupplierContactDto, {})).resolves.toEqual({});
    await expect(run(CreateSupplierContactDto, { email: 'nope' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key', async () => {
    await expect(run(CreateSupplierDto, { name: 'x', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
