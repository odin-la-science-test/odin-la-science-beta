import { BadRequestException } from '@nestjs/common';
import { createZodValidationPipe } from 'nestjs-zod';
import { ZodError } from 'zod';

/**
 * Global validation pipe (AgDR-0065 — Zod everywhere).
 *
 * Validates `createZodDto(...)` DTOs with their Zod schema and maps a failure to a
 * `BadRequestException` whose response carries `message: string[]` — the exact shape
 * `GlobalExceptionFilter` flattens (400, code `validation.schema`), so the error
 * contract is unchanged from the former class-validator `ValidationPipe`.
 *
 * Non-Zod metatypes (primitive `@Param`/`@Query`, which use explicit
 * `ParseIntPipe`/`ParseUUIDPipe`) pass through unchanged. This replaced the
 * transitional class-validator/Zod hybrid once every request DTO became a Zod DTO.
 */
function zodErrorToBadRequest(error: unknown): BadRequestException {
  if (error instanceof ZodError) {
    const messages = error.issues.map((issue) => {
      const path = issue.path.join('.');
      return path ? `${path}: ${issue.message}` : issue.message;
    });
    return new BadRequestException(messages);
  }
  return new BadRequestException('Validation failed');
}

export const AppValidationPipe = createZodValidationPipe({
  createValidationException: zodErrorToBadRequest,
});
