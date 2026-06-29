import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { SopStatus } from '../../../common/enums';
import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateStandardProcedureDto } from './create-sop.dto';
import { ApproveSopDto, UpdateSopStatusDto } from './update-sop.dto';

// AgDR-0065 — pins the SOP request-DTO validation contract (Zod), incl. the
// @Transform tags (array -> comma-joined string) reproduced via z.preprocess.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('SOP DTOs (Zod)', () => {
  it('create accepts title + version', async () => {
    await expect(
      run(CreateStandardProcedureDto, { title: 'Protocole', version: '1.0' }),
    ).resolves.toMatchObject({ title: 'Protocole', version: '1.0' });
  });

  it('create rejects missing title', async () => {
    await expect(run(CreateStandardProcedureDto, { version: '1.0' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('create joins a tags array into a string (preprocess)', async () => {
    await expect(
      run(CreateStandardProcedureDto, {
        title: 'x',
        version: '1',
        tags: ['a', 'b'],
      }),
    ).resolves.toMatchObject({ tags: 'a,b' });
  });

  it('create rejects a status outside the enum', async () => {
    await expect(
      run(CreateStandardProcedureDto, {
        title: 'x',
        version: '1',
        status: 'NOPE',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('UpdateSopStatusDto requires a valid status', async () => {
    await expect(run(UpdateSopStatusDto, { status: SopStatus.ACTIVE })).resolves.toEqual({
      status: 'ACTIVE',
    });
    await expect(run(UpdateSopStatusDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('ApproveSopDto requires approvedBy', async () => {
    await expect(run(ApproveSopDto, { approvedBy: 'Dr. X' })).resolves.toEqual({
      approvedBy: 'Dr. X',
    });
    await expect(run(ApproveSopDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });
});
