// NB: no prisma-alias import here. The alias targets the BUILT client.js; under
// ts-node the generated client is .ts, so we let `-r tsconfig-paths/register`
// resolve the `@prisma/client` path mapping instead (see package.json script).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '../src/app.module';
import { buildOpenApiDocument } from '../src/openapi-document';

// Writes docs/openapi.json from the live NestJS contract — the single source of
// truth for the frontend type generation. Run via `pnpm openapi:generate`.
// Uses preview mode so the module graph is scanned WITHOUT instantiating
// providers (no DB/Redis/MinIO connection) — keeps it fast and CI-friendly.
async function generate(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: false,
  });
  // Mirror main.ts (AgDR-0077): 'api' prefix + URI versioning defaultVersion '1'
  // compose to /api/v1/<path>. Set BEFORE building the document so the operation
  // paths inherit it (NestJS OpenAPI "Global prefix" + versioning).
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  const document = buildOpenApiDocument(app);
  const outPath = join(__dirname, '..', 'docs', 'openapi.json');
  writeFileSync(outPath, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
  // eslint-disable-next-line no-console
  console.log(
    `openapi.json written: ${Object.keys(document.paths).length} paths, ${Object.keys(document.components?.schemas ?? {}).length} schemas`,
  );
}

void generate().then(
  () => process.exit(0),
  (err: unknown) => {
    console.error(err);
    process.exit(1);
  },
);
