// Redirects bare `require('@prisma/client')` to the generated Prisma v7 client.
// Must be required before any module that imports @prisma/client.

import path from 'node:path';

// `Module._resolveFilename` is an internal Node API absent from @types/node, so
// its shape is asserted here at the require-hook boundary.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- CommonJS require-hook: must use require() to patch Module._resolveFilename before any ESM import resolves @prisma/client
const Module = require('node:module') as {
  _resolveFilename: (
    request: string,
    parent: NodeJS.Module,
    isMain: boolean,
    options?: object,
  ) => string;
};

const generatedClient = path.resolve(__dirname, 'generated/prisma/client.js');

const original = Module._resolveFilename;
Module._resolveFilename = function (
  request: string,
  parent: NodeJS.Module,
  isMain: boolean,
  options?: object,
): string {
  if (request === '@prisma/client') {
    return original.call(this, generatedClient, parent, isMain, options);
  }
  return original.call(this, request, parent, isMain, options);
};
