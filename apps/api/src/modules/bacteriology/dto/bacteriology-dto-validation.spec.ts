import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { GramStatus } from '../../../common/enums';
import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { IdentifyBacteriumDto } from './identify-bacterium.dto';

// AgDR-0065 — pins the bacteriology identify request-DTO validation contract
// (Zod): all-optional boolean tests + the gram/morpho/hemolyse enums.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Bacteriology DTOs (Zod)', () => {
  it('accepts an empty body (all fields optional)', async () => {
    await expect(run(IdentifyBacteriumDto, {})).resolves.toEqual({});
  });

  it('accepts a valid body', async () => {
    await expect(
      run(IdentifyBacteriumDto, {
        catalase: true,
        gram: GramStatus.POSITIVE,
      }),
    ).resolves.toMatchObject({ catalase: true, gram: 'POSITIVE' });
  });

  it('rejects an unknown key', async () => {
    await expect(run(IdentifyBacteriumDto, { nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-boolean value for a boolean field (catalase)', async () => {
    await expect(run(IdentifyBacteriumDto, { catalase: 'oui' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a gram value outside the enum', async () => {
    await expect(run(IdentifyBacteriumDto, { gram: 'NEUTRE' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
