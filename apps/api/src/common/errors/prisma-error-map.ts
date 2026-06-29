// Prisma -> Problem Details code mapping per AgDR-0079 §3.
// Reference: https://www.prisma.io/docs/orm/reference/error-reference

import { type Prisma } from '@prisma/client';

import type { ErrorCode } from './error-codes';

export function mapPrismaError(err: Prisma.PrismaClientKnownRequestError): {
  status: number;
  code: ErrorCode;
} {
  switch (err.code) {
    case 'P2002':
      return { status: 409, code: 'conflict.unique_violation' };
    case 'P2003':
      return { status: 409, code: 'conflict.foreign_key' };
    case 'P2014':
      return { status: 422, code: 'validation.relation' };
    case 'P2025':
      return { status: 404, code: 'resource.not_found' };
    case 'P1001':
    case 'P1002':
      return { status: 503, code: 'infra.database_unavailable' };
    default:
      return { status: 500, code: 'infra.unexpected' };
  }
}
