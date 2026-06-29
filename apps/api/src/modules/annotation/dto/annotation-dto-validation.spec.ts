import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AnnotationColor } from '../../../common/enums';
import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateAnnotationDto } from './create-annotation.dto';
import { UpdateAnnotationDto } from './update-annotation.dto';

// AgDR-0065 — pins the annotation request-DTO validation contract (Zod): the
// entityType morph-map slug + AnnotationColor enum, required entityType/entityId/content on
// create, and the all-optional update shape.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Annotation DTOs (Zod)', () => {
  it('create accepts a valid body', async () => {
    await expect(
      run(CreateAnnotationDto, {
        entityType: 'bacterium',
        entityId: 12,
        content: 'Observation',
        color: AnnotationColor.GREEN,
      }),
    ).resolves.toMatchObject({
      entityType: 'bacterium',
      entityId: 12,
      content: 'Observation',
      color: 'GREEN',
    });
  });

  it('create rejects a missing required field (content)', async () => {
    await expect(
      run(CreateAnnotationDto, { entityType: 'note', entityId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an unknown key', async () => {
    await expect(
      run(CreateAnnotationDto, {
        entityType: 'note',
        entityId: 1,
        content: 'x',
        nope: 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an entityType outside the enum', async () => {
    await expect(
      run(CreateAnnotationDto, {
        entityType: 'PLANET',
        entityId: 1,
        content: 'x',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an empty content (min 1)', async () => {
    await expect(
      run(CreateAnnotationDto, {
        entityType: 'note',
        entityId: 1,
        content: '',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects a fractional entityId — would 500 on BigInt() (#779)', async () => {
    await expect(
      run(CreateAnnotationDto, { entityType: 'note', entityId: 1.5, content: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update accepts a partial body and rejects an unknown key', async () => {
    await expect(run(UpdateAnnotationDto, { content: 'maj' })).resolves.toEqual({ content: 'maj' });
    await expect(run(UpdateAnnotationDto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });
});
