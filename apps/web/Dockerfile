# ---- Stage 1 : Build ----
# Build context = repo root (the workflow passes `context: .`). The Dockerfile
# orchestrates a pnpm workspace install so the root pnpm-lock.yaml stays the
# single source of truth (AgDR-0019 pnpm-only single lockfile). A `context:
# apps/web` build cannot see the root lockfile — `COPY pnpm-lock.yaml` then
# fails with "/pnpm-lock.yaml: not found", which is exactly what broke the
# frontend deploy after the apps/web npm→pnpm migration deleted its local
# lockfile (AgDR-0019). Mirrors apps/api/Dockerfile.
#
# node:24-alpine — current Active LTS (AgDR-0009). The former node:22 pin worked
# around i18next-parser@9 (capped at node ^22 under engine-strict); that deprecated
# tool was replaced by i18next-cli (engines >=22). Matches apps/api/Dockerfile.
FROM node:24-alpine AS build
WORKDIR /repo

# Pin pnpm to the version declared in root package.json `packageManager`
# (pnpm@10.33.4) so the frozen root lockfile validates.
RUN corepack enable && corepack prepare pnpm@10.33.4 --activate

# Workspace bootstrap: copy only the manifests pnpm needs to resolve the
# @ols/web dependency closure (root + every workspace package.json) for a
# cacheable install layer.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json .npmrc ./
COPY apps/web/package.json apps/web/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/tailwind-config/package.json packages/tailwind-config/
COPY packages/typescript-config/package.json packages/typescript-config/

# Filter install to @ols/web + its transitive workspace deps (--filter <ws>...).
RUN pnpm install --frozen-lockfile --filter=@ols/web...

# Copy the rest of the workspace and build apps/web (tsc -b && vite build).
COPY . .
ARG VITE_SENTRY_DSN=""
ENV VITE_SENTRY_DSN=$VITE_SENTRY_DSN
RUN pnpm --filter=@ols/web run build

# ---- Stage 2 : Runtime (nginx) ----
FROM nginx:1.29-alpine
# Patch OS packages to alpine's latest patch level at build time — the AgDR-0140
# trivy gate fails on fixable HIGH/CRITICAL, and the nginx:1.29-alpine tag lags
# alpine's package repo (e.g. CVE-2026-45447, openssl Heap-UAF in PKCS7_verify,
# fixed in libssl3/libcrypto3 3.5.7-r0). Mirrors the api image fix (#611, #614).
RUN apk --no-cache upgrade
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_HOST=backend
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q --spider http://127.0.0.1:80/ || exit 1

# Run as non-root for security
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown -R nginx:nginx /var/run/nginx.pid && \
    chown -R nginx:nginx /etc/nginx/conf.d

USER nginx

CMD ["nginx", "-g", "daemon off;"]
