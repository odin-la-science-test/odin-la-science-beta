import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

// Single source of truth for the OpenAPI document. Used both by the running
// server (main.ts, served at /swagger) and by the `openapi:generate` script
// that writes docs/openapi.json. Keeping it here prevents the served doc and
// the committed artifact from drifting apart.
//
// NOTE: the caller is responsible for app.setGlobalPrefix('api') +
// app.enableVersioning({ type: URI, defaultVersion: '1' }) BEFORE calling this
// (AgDR-0077), so the document's operation paths inherit the served /api/v1/
// prefix (per NestJS OpenAPI "Global prefix": createDocument inherits unless
// ignoreGlobalPrefix).
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('OLS API')
    .setDescription('Odin La Science — API Backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  // cleanupOpenApiDoc strips nestjs-zod internal metadata so Zod DTOs render as
  // clean OpenAPI schemas alongside the @ApiProperty-decorated ones.
  return cleanupOpenApiDoc(
    SwaggerModule.createDocument(app, config, {
      // AgDR-0077: URI versioning (defaultVersion '1') makes NestJS suffix
      // operationIds with `_v1` by default. Keep the version-less operationId so
      // the orval-generated client function names stay stable — the version is
      // carried by the path (/api/v1/...), not the operation name. Revisit the
      // factory to include the version once v2 controllers actually appear.
      operationIdFactory: (controllerKey, methodKey) => `${controllerKey}_${methodKey}`,
    }),
  );
}
