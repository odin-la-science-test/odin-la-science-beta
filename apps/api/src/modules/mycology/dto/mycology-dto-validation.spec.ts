import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { FungusTypeDto, IdentifyFungusDto } from './identify-fungus.dto';

// AgDR-0065 — pins the mycology identify request-DTO validation contract (Zod):
// all-optional booleans + the type/category enums.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Mycology DTOs (Zod)', () => {
  it('accepts an empty body (all fields optional)', async () => {
    await expect(run(IdentifyFungusDto, {})).resolves.toEqual({});
  });

  it('accepts a valid body', async () => {
    await expect(
      run(IdentifyFungusDto, {
        type: FungusTypeDto.LEVURES,
        aerobic: true,
      }),
    ).resolves.toMatchObject({ type: 'LEVURES', aerobic: true });
  });

  it('rejects an unknown key', async () => {
    await expect(run(IdentifyFungusDto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a type outside the enum', async () => {
    await expect(run(IdentifyFungusDto, { type: 'ALGUES' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-boolean boolean value (dimorphic)', async () => {
    await expect(run(IdentifyFungusDto, { dimorphic: 'non' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
