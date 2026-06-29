import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateExperimentDto } from './create-experiment.dto';
import { CreateMilestoneDto } from './create-milestone.dto';
import { CreateProjectDto } from './create-project.dto';
import { CreateProjectMemberDto } from './create-project-member.dto';
import { UpdateProjectMemberDto } from './update-project-member.dto';

// AgDR-0065 — pins the project request-DTO validation contract through the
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

describe('Project DTOs (Zod)', () => {
  describe('CreateProjectDto (nested initialMembers)', () => {
    it('accepts a valid body with nested members', async () => {
      await expect(
        run(CreateProjectDto, {
          name: 'Projet X',
          status: 'ACTIVE',
          initialMembers: [{ userId: 1, role: 'LEAD' }, { userId: 2 }],
        }),
      ).resolves.toMatchObject({ name: 'Projet X' });
    });

    it('rejects a missing required name', async () => {
      await expect(run(CreateProjectDto, { description: 'no name' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateProjectDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a nested member missing userId', async () => {
      await expect(
        run(CreateProjectDto, {
          name: 'ok',
          initialMembers: [{ role: 'LEAD' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a nested member with a bad role', async () => {
      await expect(
        run(CreateProjectDto, {
          name: 'ok',
          initialMembers: [{ userId: 1, role: 'KING' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateExperimentDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateExperimentDto, { name: 'Manip 1', kanbanStatus: 'TODO' }),
      ).resolves.toMatchObject({ name: 'Manip 1' });
    });

    it('rejects a missing required name', async () => {
      await expect(run(CreateExperimentDto, { protocol: 'p' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateExperimentDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateMilestoneDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateMilestoneDto, { name: 'Jalon 1', status: 'DRAFT' }),
      ).resolves.toMatchObject({ name: 'Jalon 1' });
    });

    it('rejects a missing required name', async () => {
      await expect(run(CreateMilestoneDto, { description: 'x' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateMilestoneDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateProjectMemberDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateProjectMemberDto, { userId: 3, role: 'OWNER' }),
      ).resolves.toMatchObject({ userId: 3 });
    });

    it('rejects a missing required userId', async () => {
      await expect(run(CreateProjectMemberDto, { role: 'OWNER' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateProjectMemberDto, { userId: 3, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateProjectMemberDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(UpdateProjectMemberDto, { role: 'CONTRIBUTOR' })).resolves.toMatchObject({
        role: 'CONTRIBUTOR',
      });
    });

    it('rejects a missing required role', async () => {
      await expect(run(UpdateProjectMemberDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateProjectMemberDto, { role: 'OWNER', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
