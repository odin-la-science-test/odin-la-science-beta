# CI runner job image — AgDR-0107 §gotcha #5 option (b).
#
# The KEDA runner pods automount the host Docker socket but the job image must
# provide the `docker` CLI + plugins itself (the socket alone is not enough), and
# the pods have restricted egress (no Debian apt mirror), so tools cannot be
# apt/pip installed at job time. This image bakes in everything the CI jobs need,
# referenced from the runner `labels:` in forgejo-scaled-job.yml.
#
#   node:24-bookworm        — AgDR-0009 (Node 24 Active LTS)
#   pnpm@10.33.4 (corepack) — the package manager, baked at BUILD time so the CI
#                             setup composite runs it directly and does NOT use
#                             pnpm/action-setup (which self-downloads pnpm from
#                             registry.npmjs.org at job time regardless of a baked
#                             binary — a proven job-time flake under runner load:
#                             #600; hit #424/#599/#603/#605/#617 this cycle). The
#                             version MUST track package.json `packageManager`.
#   docker-ce-cli           — `docker …` against the automounted socket
#   docker-buildx-plugin    — `docker buildx build` (image build/push, AgDR-0106)
#   docker-compose-plugin   — `docker compose config` (compose-validity fitness
#                             [AgDR-0100] + deployment conformance [AgDR-0156])
#   jq                      — JSON wrangling in build/deploy steps
#   cosign                  — image + SBOM signing (AgDR-0134 SLSA L3)
#   semgrep                 — SAST (AgDR-0138), pre-installed
#   zizmor                  — workflow security (AgDR-0028)
#   hadolint                — Dockerfile lint (AgDR-0028), config-lint job
#   actionlint              — workflow lint (AgDR-0028), config-lint job
#   trivy                   — vuln + misconfig scan (AgDR-0140), trivy-fs/-config
#   trufflehog              — verified secret scan (AgDR-0139), secret-scan job
#
# Build + push (on a host WITH egress, e.g. the VPS):
#   docker build -f deploy/keda/ci-runner.Dockerfile \
#     -t forgejo.odinlascience.fr/odin-la-science/ci-runner:node24 deploy/keda
#   docker push forgejo.odinlascience.fr/odin-la-science/ci-runner:node24
# (push needs a PACKAGES_TOKEN scoped write:package — AgDR-0107 §gotcha #6.)
FROM node:24-bookworm

# Docker CLI + buildx + compose plugins from Docker's official apt repository
# (the daemon is the automounted host /var/run/docker.sock). git/curl/jq/pipx are
# the common CI prerequisites.
# apt versions intentionally unpinned: CI tooling (docker CLI/plugins +
# prerequisites) tracked at the Debian repo's current versions, not
# reproducibility-critical app deps (same rationale as the DL3013 pip ignore
# below); pinning breaks the image on every upstream point release. The bare
# directive must sit on the line directly above RUN for hadolint to honour it.
# hadolint ignore=DL3008
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl gnupg git jq pipx \
 && install -m 0755 -d /etc/apt/keyrings \
 && curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc \
 && chmod a+r /etc/apt/keyrings/docker.asc \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian bookworm stable" \
      > /etc/apt/sources.list.d/docker.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends docker-ce-cli docker-buildx-plugin docker-compose-plugin \
 && rm -rf /var/lib/apt/lists/*

# pnpm — baked via corepack (ships with node:24) at the exact package.json
# `packageManager` version. The CI setup composite (.forgejo/actions/setup) runs
# this baked pnpm directly and verifies its version; it does NOT use
# pnpm/action-setup, which self-downloads pnpm from registry.npmjs.org at job time
# (GET /pnpm) even when a matching pnpm is already on PATH — that fetch times out
# under concurrent runner load (#600/#617), the same job-time-download flake class
# the tools below are baked to avoid. corepack fetches pnpm at BUILD time (the VPS
# has egress); at job time pnpm is already on PATH at the matching version.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable \
 && corepack prepare pnpm@10.33.4 --activate

# cosign — official sigstore binary (AgDR-0134 image signing).
RUN curl -fsSL -o /usr/local/bin/cosign \
      https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-amd64 \
 && chmod +x /usr/local/bin/cosign

# Python-based SAST tools (AgDR-0138 semgrep; zizmor) via pipx, on PATH.
# hadolint DL3013 (pin pip versions) intentionally ignored: these are CI security
# tools we want at their latest published rules/engine, not pinned.
ENV PIPX_BIN_DIR=/usr/local/bin
# hadolint ignore=DL3013
RUN pipx install semgrep \
 && pipx install zizmor

# hadolint + actionlint — config linters for the Security / config-lint job
# (AgDR-0028). Baked here (NOT installed at job time) so the restricted-egress
# runners don't fetch them from github.com under concurrent CI load — a proven
# flake source (config-lint went green→red on identical inputs when the job-time
# downloads raced). hadolint pinned to v2.14.0 (the version the job targets);
# actionlint via its official installer (`[VERSION] [DIR]`, DIR must exist).
# The installer is fetched to a file then run with `bash <file> ARGS` (NOT
# `curl | bash`): Docker RUN uses /bin/sh (dash, no `<()` process substitution),
# and a pipe trips hadolint DL4006 (pipefail) + would hide a failed download —
# fetching to a file fails loudly.
RUN curl -fsSL -o /usr/local/bin/hadolint \
      https://github.com/hadolint/hadolint/releases/download/v2.14.0/hadolint-Linux-x86_64 \
 && chmod +x /usr/local/bin/hadolint \
 && curl -fsSL -o /tmp/download-actionlint.bash \
      https://raw.githubusercontent.com/rhysd/actionlint/main/scripts/download-actionlint.bash \
 && bash /tmp/download-actionlint.bash latest /usr/local/bin \
 && rm /tmp/download-actionlint.bash

# trivy + trufflehog — security scanners for the Security workflow (trivy-fs,
# trivy-config, secret-scan). Baked here (NOT curl-installed at job time), same
# proven flake class as hadolint/actionlint above — trivy-config went green→red
# on a no-IaC PR because its job-time install raced. Official install scripts are
# fetched to a file then run with `sh <file>` (NOT `curl | sh` → no hadolint
# DL4006, and a failed download fails loudly). trivy's misconfiguration "checks
# bundle" is embedded in the binary at build time, so `trivy config
# --skip-check-update` runs fully offline (no network at scan). The trivy-fs vuln
# DB stays a fresh download (a baked DB would be stale = a security regression).
RUN curl -fsSL -o /tmp/trivy-install.sh \
      https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh \
 && sh /tmp/trivy-install.sh -b /usr/local/bin \
 && curl -fsSL -o /tmp/trufflehog-install.sh \
      https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh \
 && sh /tmp/trufflehog-install.sh -b /usr/local/bin \
 && rm /tmp/trivy-install.sh /tmp/trufflehog-install.sh

# Sanity: fail the build if any tool is missing.
RUN docker --version && docker buildx version && docker compose version \
 && cosign version && jq --version && semgrep --version && zizmor --version \
 && hadolint --version && actionlint --version \
 && trivy --version && trufflehog --version && node --version && pnpm --version
