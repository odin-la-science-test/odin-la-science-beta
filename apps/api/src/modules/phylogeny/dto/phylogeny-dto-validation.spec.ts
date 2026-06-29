import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreatePhyloNodeDto } from './create-phylo-node.dto';
import { CreatePhyloTreeDto } from './create-phylo-tree.dto';

// AgDR-0065 — pins the phylogeny request-DTO validation contract (Zod): the
// required name + method enum on the tree, the all-optional node DTO, and the
// strictObject unknown-key rejection.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Phylogeny DTOs (Zod)', () => {
  describe('CreatePhyloTreeDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreatePhyloTreeDto, {
          name: 'Arbre 1',
          method: 'NJ',
          drawingMode: 'CLADOGRAM',
        }),
      ).resolves.toMatchObject({ name: 'Arbre 1', method: 'NJ' });
    });

    it('rejects a missing required field (method)', async () => {
      await expect(run(CreatePhyloTreeDto, { name: 'Arbre 1' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a method outside the enum', async () => {
      await expect(
        run(CreatePhyloTreeDto, { name: 'Arbre 1', method: 'BAYESIAN' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreatePhyloTreeDto, { name: 'Arbre 1', method: 'NJ', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreatePhyloNodeDto', () => {
    it('accepts an empty body (all fields optional)', async () => {
      await expect(run(CreatePhyloNodeDto, {})).resolves.toEqual({});
    });

    it('accepts a valid body', async () => {
      await expect(
        run(CreatePhyloNodeDto, { label: 'root', branchLength: 0.5 }),
      ).resolves.toMatchObject({ label: 'root' });
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreatePhyloNodeDto, { nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a label over its max length (255)', async () => {
      await expect(run(CreatePhyloNodeDto, { label: 'x'.repeat(256) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
