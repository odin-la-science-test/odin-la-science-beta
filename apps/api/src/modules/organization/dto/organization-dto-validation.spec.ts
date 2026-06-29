import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { AddOrgMemberDto } from './add-org-member.dto';
import { CreateOrganizationDto } from './create-organization.dto';
import { CreateSupervisionDto } from './create-supervision.dto';
import { UpdateOrganizationDto } from './update-organization.dto';
import { UpdateSeatsDto } from './update-seats.dto';

// AgDR-0065 — pins the organization request-DTO validation contract through the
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

describe('Organization DTOs (Zod)', () => {
  describe('AddOrgMemberDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(AddOrgMemberDto, { email: 'member@ols.fr', role: 'ADMIN' }),
      ).resolves.toMatchObject({ email: 'member@ols.fr', role: 'ADMIN' });
    });

    it('rejects a missing required field', async () => {
      await expect(run(AddOrgMemberDto, { email: 'member@ols.fr' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(AddOrgMemberDto, {
          email: 'member@ols.fr',
          role: 'ADMIN',
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a role outside the enum', async () => {
      await expect(
        run(AddOrgMemberDto, { email: 'member@ols.fr', role: 'VIEWER' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateOrganizationDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateOrganizationDto, {
          name: 'OLS',
          description: 'desc',
          type: 'ENTREPRISE',
          website: 'https://ols.example',
          ownerEmail: 'owner@ols.fr',
        }),
      ).resolves.toMatchObject({ name: 'OLS', type: 'ENTREPRISE' });
    });

    it('rejects a missing required field', async () => {
      await expect(run(CreateOrganizationDto, { description: 'desc' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateOrganizationDto, { name: 'OLS', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an empty name (min 1)', async () => {
      await expect(run(CreateOrganizationDto, { name: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a type outside the enum', async () => {
      await expect(
        run(CreateOrganizationDto, { name: 'OLS', type: 'STARTUP' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateSupervisionDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateSupervisionDto, { supervisorId: 1, superviseeId: 2 }),
      ).resolves.toMatchObject({ supervisorId: 1, superviseeId: 2 });
    });

    it('rejects a missing required field', async () => {
      await expect(run(CreateSupervisionDto, { supervisorId: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateSupervisionDto, {
          supervisorId: 1,
          superviseeId: 2,
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('UpdateOrganizationDto', () => {
    it('accepts a valid partial body', async () => {
      await expect(run(UpdateOrganizationDto, { name: 'Renamed' })).resolves.toMatchObject({
        name: 'Renamed',
      });
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateOrganizationDto, { name: 'Renamed', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a name > 255', async () => {
      await expect(run(UpdateOrganizationDto, { name: 'a'.repeat(256) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateSeatsDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(UpdateSeatsDto, { seatsTotal: 5 })).resolves.toEqual({
        seatsTotal: 5,
      });
    });

    it('accepts an empty body (all fields optional)', async () => {
      await expect(run(UpdateSeatsDto, {})).resolves.toEqual({});
    });

    it('accepts a null seatsTotal', async () => {
      await expect(run(UpdateSeatsDto, { seatsTotal: null })).resolves.toEqual({
        seatsTotal: null,
      });
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateSeatsDto, { seatsTotal: 5, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a negative seatsTotal (min 0)', async () => {
      await expect(run(UpdateSeatsDto, { seatsTotal: -1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a non-integer seatsTotal', async () => {
      await expect(run(UpdateSeatsDto, { seatsTotal: 1.5 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
