# Multi-stage build for the NestJS API.
# AgDR-0009: Node.js Active LTS (Node 24).
# AgDR-0019: pnpm as the package manager.
# AgDR-0072: live/ready/deep healthcheck split — Docker HEALTHCHECK targets /live (restart semantics).
# AgDR-0099: Docker as container runtime + multi-stage build convention.
# AgDR-0134: dependency digest pinning — pin the base image with @sha256:<digest> in your consumer.
# AgDR-0183: argon2id needs python3+make+g++ on alpine (musl libc, no prebuilt wheel).
# C2PA content credentials (EU AI Act Art. 50): the c2pa-node native addon ships NO musl
#   prebuilt — only glibc on linux. On alpine it must be compiled from Rust source, so the
#   builder adds a Rust + OpenSSL toolchain and forces the source build with
#   SKIP_BINARY_DOWNLOAD=1 (else postinstall fetches the glibc binary, which won't load on
#   musl). cargo intermediates go outside the package tree (CARGO_TARGET_DIR) so the multi-GB
#   target/ is not copied into the runtime image by `pnpm deploy` — only the final c2pa.node
#   stays. The runtime stage stays toolchain-free. Requires c2pa-node in pnpm-workspace.yaml
#   onlyBuiltDependencies.

# ---- Stage 1 : Builder ----
# Install all deps (incl. dev), compile native modules (argon2 via node-gyp-build,
# c2pa-node via cargo), generate the Prisma client, transpile TypeScript, then write a
# self-contained production tree via `pnpm deploy --legacy --prod` for the runtime stage.
FROM node:24-alpine AS builder

# Native build tools for argon2id (AgDR-0183) — alpine = musl libc, argon2 npm has
# no prebuilt binary, so node-gyp-build compiles from source.
# Plus the Rust + OpenSSL toolchain for c2pa-node's musl source build: cargo (pulls rust),
# openssl-dev + pkgconfig (the c2pa-rs / reqwest crypto backend links system OpenSSL),
# musl-dev (link target), perl (OpenSSL build scripts).
RUN apk add --no-cache python3 make g++ cargo openssl-dev openssl-libs-static pkgconfig musl-dev perl

# c2pa-node has no musl prebuilt → force its postinstall to build the addon from Rust source
# instead of downloading the glibc binary. Builder-only; the runtime stage runs no install
# scripts. CARGO_TARGET_DIR keeps the multi-GB cargo target/ out of the package so `pnpm
# deploy` does not bloat the runtime image (only the final c2pa.node is carried over).
ENV SKIP_BINARY_DOWNLOAD=1
ENV CARGO_TARGET_DIR=/tmp/c2pa-cargo-target

WORKDIR /repo

# Pin pnpm to the version declared in root package.json `packageManager`
# (currently pnpm@10.33.4). `--legacy` flag on `pnpm deploy` requires >= 10.2.1.
RUN corepack enable && corepack prepare pnpm@10.33.4 --activate

# Workspace bootstrap : copy only the manifests pnpm needs to resolve
# (root + every workspace package.json) for a cacheable install layer.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/tailwind-config/package.json packages/tailwind-config/
COPY packages/typescript-config/package.json packages/typescript-config/

# Filter install to @ols/api + transitive workspace deps.
RUN pnpm install --frozen-lockfile --filter=@ols/api...

# Copy the rest of the workspace and build apps/api
COPY . .
WORKDIR /repo/apps/api
RUN pnpm exec prisma generate && pnpm run build

# Production-deployable subset for runtime via `pnpm deploy` — canonical pnpm
# pattern per https://pnpm.io/cli/deploy. Replaces the earlier `cp -R node_modules`
# anti-pattern which silently dangles at runtime: pnpm's symlinked node_modules
# tree points to `.pnpm/` at the workspace root, which isn't copied across stages
# the obvious way, so `require()` fails with MODULE_NOT_FOUND.
# `pnpm deploy` writes a self-contained tree (localized virtual store) at the
# target path. `--legacy` opts out of the pnpm-10 mandatory
# `inject-workspace-packages=true` requirement. `--prod` excludes devDependencies.
WORKDIR /repo
# `--config.strict-peer-dependencies=false`: the prod-deploy prune must not fail
# on unmet-peer warnings when the root .npmrc sets strict-peer-dependencies=true
# (a build-time concern only — peers are dev-graph hygiene, not a runtime gate).
# Carried in the template (not "consumer-appended"): appending to this managed
# RUN line would diverge from the paved-road and the next sync would revert it
# (the anti-tamper-managed-file reality), so the safe default lives here.
RUN pnpm --filter=@ols/api --prod --legacy --config.strict-peer-dependencies=false deploy /prod-deploy

# ---- Stage 2 : Runtime ----
# Minimal image : only dist/ + production node_modules + prisma/
FROM node:24-alpine AS runtime

ENV NODE_ENV=production
WORKDIR /app

# Patch OS packages to alpine's latest available patch level at build time. The
# AgDR-0140 trivy gate fails the build on FIXABLE HIGH/CRITICAL, and the
# node:24-alpine tag lags alpine's package repo — e.g. CVE-2026-45447 (openssl
# Heap-UAF in PKCS7_verify) is fixed in libssl3/libcrypto3 3.5.7-r0 in the repo
# while the base tag still ships 3.5.6-r0. `apk upgrade` pulls the patched
# packages; node itself is not apk-managed, so it is unaffected.
RUN apk --no-cache upgrade

RUN addgroup -S app && adduser -S app -G app

# Self-contained prod node_modules (no symlinks to a workspace root).
COPY --from=builder --chown=app:app /prod-deploy/node_modules ./node_modules

# Compiled artefacts. With nest-cli.json `sourceRoot: src`, TypeScript compiles
# to `dist/main.js` (not `dist/src/main.js`).
COPY --from=builder --chown=app:app /repo/apps/api/dist ./dist

# Prisma schema + migrations (required if you run `prisma migrate deploy` from
# a separate admin step per AgDR-0071 — boot CMD intentionally does not migrate).
COPY --from=builder --chown=app:app /repo/apps/api/prisma ./prisma

# package.json kept for runtime packages that read it (e.g. version/name).
COPY --from=builder --chown=app:app /repo/apps/api/package.json ./package.json

# Prisma 7 config (datasource url + migrations path) — required by the separate
# `prisma migrate deploy` admin step (AgDR-0071), NOT by the app at boot.
COPY --from=builder --chown=app:app /repo/apps/api/prisma.config.ts ./prisma.config.ts

USER app
EXPOSE 8080

# AgDR-0072: HEALTHCHECK = restart semantics → /live (always 200 while the process
# is up). LB traffic-routing uses /ready (flips 503 on SIGTERM for graceful drain)
# but Docker's restart loop does not — it's a separate concern.
# Path = setGlobalPrefix('api') + @Controller({ path: 'health', version: '1' }).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --quiet --spider http://localhost:8080/api/v1/health/live || exit 1

CMD ["node", "dist/main.js"]
