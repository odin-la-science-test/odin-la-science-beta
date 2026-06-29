import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateContactDto } from './create-contact.dto';
import { UpdateContactDto } from './update-contact.dto';

// AgDR-0065 — pins the contact request-DTO validation contract through the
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

describe('Contact DTOs (Zod)', () => {
  it('accepts an empty body (all fields optional)', async () => {
    await expect(run(CreateContactDto, {})).resolves.toEqual({});
  });

  it('accepts a complete valid contact', async () => {
    const body = {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      phone: '+33102030405',
      organization: 'Analytical Engine',
      jobTitle: 'Mathematician',
      notes: 'note',
      favorite: true,
      collectionId: 3,
    };
    await expect(run(CreateContactDto, body)).resolves.toEqual(body);
  });

  it('rejects an invalid email', async () => {
    await expect(run(CreateContactDto, { email: 'nope' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a firstName > 255', async () => {
    await expect(run(CreateContactDto, { firstName: 'a'.repeat(256) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-boolean favorite value', async () => {
    await expect(run(CreateContactDto, { favorite: 'yes' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-numeric collectionId', async () => {
    await expect(run(CreateContactDto, { collectionId: '3' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  // #738 — collectionId is fed to BigInt(...); a fractional value threw a
  // RangeError → 500. Reject it at the edge with a 400.
  it('rejects a fractional collectionId (#738)', async () => {
    await expect(run(CreateContactDto, { collectionId: 2.5 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown property (strictObject)', async () => {
    await expect(run(UpdateContactDto, { firstName: 'Ada', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
