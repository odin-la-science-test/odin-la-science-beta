import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateTicketDto } from './create-ticket.dto';
import { CreateTicketMessageDto } from './create-ticket-message.dto';
import { UpdateTicketDto } from './update-ticket.dto';
import { UpdateTicketStatusDto } from './update-ticket-status.dto';

// AgDR-0065 — pins the support module DTOs (enum categories/priorities/status).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Support DTOs (Zod)', () => {
  describe('CreateTicketDto', () => {
    const valid = { subject: 'Bug au login', priority: 'HIGH' };

    it('accepts a valid body', async () => {
      await expect(run(CreateTicketDto, valid)).resolves.toMatchObject(valid);
    });

    it('rejects a missing required field (subject)', async () => {
      await expect(run(CreateTicketDto, { priority: 'HIGH' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an invalid priority enum value', async () => {
      await expect(
        run(CreateTicketDto, { subject: 'x', priority: 'URGENT' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateTicketDto, { ...valid, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    // #731 — subject maps to a VarChar(500) column; an oversized subject reached
    // the DB and surfaced as a 500. The DTO must now reject it with a 400.
    it('accepts a 500-char subject (the VarChar(500) boundary)', async () => {
      await expect(run(CreateTicketDto, { subject: 'x'.repeat(500) })).resolves.toMatchObject({
        subject: 'x'.repeat(500),
      });
    });

    it('rejects a subject over 500 chars (#731)', async () => {
      await expect(run(CreateTicketDto, { subject: 'x'.repeat(501) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateTicketMessageDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateTicketMessageDto, { content: 'Voici ma réponse' }),
      ).resolves.toMatchObject({ content: 'Voici ma réponse' });
    });

    it('rejects a missing required field (content)', async () => {
      await expect(run(CreateTicketMessageDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty content (IsNotEmpty)', async () => {
      await expect(run(CreateTicketMessageDto, { content: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateTicketMessageDto, { content: 'x', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateTicketDto', () => {
    it('accepts an empty body (all fields optional)', async () => {
      await expect(run(UpdateTicketDto, {})).resolves.toEqual({});
    });

    it('rejects an invalid category enum value', async () => {
      await expect(run(UpdateTicketDto, { category: 'NOPE' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a subject over 500 chars (#731)', async () => {
      await expect(run(UpdateTicketDto, { subject: 'x'.repeat(501) })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateTicketDto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('UpdateTicketStatusDto', () => {
    it('accepts a valid status', async () => {
      await expect(run(UpdateTicketStatusDto, { status: 'RESOLVED' })).resolves.toMatchObject({
        status: 'RESOLVED',
      });
    });

    it('rejects a missing required field (status)', async () => {
      await expect(run(UpdateTicketStatusDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an invalid status enum value', async () => {
      await expect(run(UpdateTicketStatusDto, { status: 'PENDING' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateTicketStatusDto, { status: 'OPEN', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
