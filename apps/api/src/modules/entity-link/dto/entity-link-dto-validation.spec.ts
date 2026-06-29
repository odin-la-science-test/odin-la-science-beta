import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateEntityLinkDto } from './create-entity-link.dto';
import { UpsertCanvasLayoutDto } from './query-entity-link.dto';

// AgDR-0065 — pins the entity-link request-DTO validation contract (Zod): the
// morph-map slug on both endpoints, the closed `linkType` allow-list, and the
// strict (unknown-key-rejecting) object shape.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

const validCreate = {
  sourceType: 'notebook-entry',
  sourceId: 1,
  targetType: 'sop',
  targetId: 2,
  linkType: 'notebook-entry-sop',
};

describe('EntityLink DTOs (Zod)', () => {
  it('create accepts a valid body', async () => {
    await expect(run(CreateEntityLinkDto, validCreate)).resolves.toMatchObject({
      sourceType: 'notebook-entry',
      targetType: 'sop',
      linkType: 'notebook-entry-sop',
    });
  });

  it('create accepts an optional metadata object', async () => {
    await expect(
      run(CreateEntityLinkDto, { ...validCreate, metadata: { note: 'x' } }),
    ).resolves.toMatchObject({ metadata: { note: 'x' } });
  });

  it('create rejects an unknown sourceType slug', async () => {
    await expect(
      run(CreateEntityLinkDto, { ...validCreate, sourceType: 'PLANET' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an unknown targetType slug', async () => {
    await expect(
      run(CreateEntityLinkDto, { ...validCreate, targetType: 'PLANET' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects a linkType outside the allow-list', async () => {
    await expect(
      run(CreateEntityLinkDto, { ...validCreate, linkType: 'blocks' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects a missing required field (targetId)', async () => {
    const { targetId: _omit, ...body } = validCreate;
    await expect(run(CreateEntityLinkDto, body)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create rejects an unknown key', async () => {
    await expect(run(CreateEntityLinkDto, { ...validCreate, nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('canvas-layout upsert accepts a valid body', async () => {
    await expect(
      run(UpsertCanvasLayoutDto, {
        canvasKey: 'phylogeny:1',
        entityType: 'phylogeny-node',
        entityId: 9,
        x: 12.5,
        y: -4,
      }),
    ).resolves.toMatchObject({ canvasKey: 'phylogeny:1', x: 12.5, y: -4 });
  });

  it('canvas-layout upsert rejects a missing coordinate', async () => {
    await expect(
      run(UpsertCanvasLayoutDto, {
        canvasKey: 'phylogeny:1',
        entityType: 'phylogeny-node',
        entityId: 9,
        x: 12.5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
