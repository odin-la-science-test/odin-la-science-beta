## [1.101.8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.7...v1.101.8) (2026-06-23)


### Bug Fixes

* **web:** hide decorative landing mockups from assistive tech ([#797](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/797)) ([73ee336](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/73ee336e645ad9f71739e6ec46490e0bfb5e28ec))

## [1.101.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.6...v1.101.7) (2026-06-22)


### Bug Fixes

* **api:** stamp organizationId on per-item audit rows (budget/microplate/phylogeny) ([#777](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/777)) ([d53f6dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d53f6ddadc4f2991d75b41e83b5e6b1bb117670e))

## [1.101.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.5...v1.101.6) (2026-06-22)


### Bug Fixes

* **web:** keep DataCardGrid under the line budget via CollectionEmpty `bordered` ([#830](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/830)) ([f652198](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f652198d8e3f5f68b58e79a7eeee6bd4dc8401d4))

## [1.101.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.4...v1.101.5) (2026-06-22)


### Bug Fixes

* **api:** don't process.exit from the OTel SIGTERM handler — let main own drain ([#767](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/767)) ([8846c4f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8846c4f2a57c0ae707ce19369f41755eab60c62a))

## [1.101.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.3...v1.101.4) (2026-06-22)


### Bug Fixes

* **idempotency:** carry discriminator on `code` so the filter preserves it ([#782](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/782)) ([e1218aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1218aa79b4d7513b0a3414c48c8a35f8ac45c0e))

## [1.101.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.2...v1.101.3) (2026-06-22)


### Bug Fixes

* **landing:** honor prefers-reduced-motion in landing.css ([#794](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/794)) ([410a1e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/410a1e5de5d2d4236a7e584ecfb7e90e4c2fd6f0))

## [1.101.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.1...v1.101.2) (2026-06-22)


### Bug Fixes

* **landing:** accessible name + focus ring for scroll-progress button ([#796](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/796)) ([e27ef12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e27ef12b1711a6aac75ba064936e28af3235e788))

## [1.101.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.101.0...v1.101.1) (2026-06-22)


### Bug Fixes

* **ci:** set NODE_OPTIONS heap so node jobs stop OOMing (sync spr[#168](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/168) + storybook) ([#877](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/877)) ([35ccaaf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/35ccaaf59aca5f03183b66ba5f9d5754ffa698b1))

# [1.101.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.100.2...v1.101.0) (2026-06-22)


### Features

* **keda:** mechanically enforce the prod-reserve (ResourceQuota + LimitRange) ([#873](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/873)) ([4ec737c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4ec737cc19cfed19fa27f77a65e508ff6f3e917d))

## [1.100.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.100.1...v1.100.2) (2026-06-22)


### Bug Fixes

* **ci:** per-attempt timeout on the trivy db pull so a hung download cannot stall ci ([#874](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/874)) ([7be4dad](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7be4dad03d3748a5c6d750050e94d71895fcc90e))

## [1.100.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.100.0...v1.100.1) (2026-06-21)


### Bug Fixes

* **a11y:** add accessible names to icon-only buttons ([#791](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/791), [#792](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/792)) ([4a6660d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4a6660d3560840402e85a9a008be33a2f84915f2))

# [1.100.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.7...v1.100.0) (2026-06-21)


### Features

* **autonomy:** bound in-flight prs in the autonomous stop hook (sync spr[#164](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/164)/[#165](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/165)) ([#866](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/866)) ([f2be4c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f2be4c705b2a427b1c17b15c7e3419e2113964f1))

## [1.99.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.6...v1.99.7) (2026-06-21)


### Bug Fixes

* **keda:** size per-pod cpu to the workload (1->3 cores) to stop CI job timeouts ([#865](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/865)) ([91e346c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/91e346c85520536851fec552c901f6bbbf65aa8c))

## [1.99.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.5...v1.99.6) (2026-06-21)


### Bug Fixes

* **api:** reject fractional ids on BigInt-fed DTO fields ([#778](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/778), [#779](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/779), [#781](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/781)) ([#863](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/863)) ([c558665](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c5586659a21f8715cb5dceb55ca2d059eb2e591f))

## [1.99.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.4...v1.99.5) (2026-06-21)


### Bug Fixes

* **oos-alert:** translate French exception messages to English ([#764](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/764)) ([#862](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/862)) ([fc65267](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fc65267399af1c564a483c39de1d60659f8b6994))

## [1.99.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.3...v1.99.4) (2026-06-21)


### Bug Fixes

* **test:** drop legacy Spring-Data page mocks from contacts e2e ([#803](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/803)) ([#859](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/859)) ([9757d11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9757d11c25db70409f291b4fb67703a25a9f56df))

## [1.99.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.2...v1.99.3) (2026-06-21)


### Bug Fixes

* **security:** neutralise CSV formula injection in export helpers ([#799](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/799)) ([#858](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/858)) ([7ef6321](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7ef632111d73b132964fe4eb2042afd68641d7bf))

## [1.99.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.1...v1.99.2) (2026-06-21)


### Bug Fixes

* **justfile:** drop dead obs-stack-up/down recipes (orphaned by [#400](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/400)) ([#861](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/861)) ([f1bb694](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f1bb69424b3006be839f55c381c6d33fbbcf34fd))

## [1.99.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.99.0...v1.99.1) (2026-06-21)


### Bug Fixes

* **autonomy:** session-scope the autonomous flag to stop cross-session bleed ([#860](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/860)) ([311428a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/311428a40a686eef2cb487f8c1582fd65afe692e))

# [1.99.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.98.2...v1.99.0) (2026-06-21)


### Features

* **autonomy:** no-babysitting hook + sweep auto-arm + dynamic autofix surfaces ([#857](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/857)) ([d348e26](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d348e2666b5d7e8160f601cf636d05313fd17f29))

## [1.98.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.98.1...v1.98.2) (2026-06-21)


### Bug Fixes

* **security:** suppress unfixable c2pa-node rust CVEs in the Trivy gate ([50ccc76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/50ccc765694fc8574a21e8eb949d587863dcfecb))

## [1.98.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.98.0...v1.98.1) (2026-06-20)


### Bug Fixes

* **health:** probe object storage via S3 API, not MinIO-only /minio/health/live ([#843](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/843)) ([#845](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/845)) ([5b29350](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b29350a91f94c2fb46c4922fbd9554a07f51e77))

# [1.98.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.97.0...v1.98.0) (2026-06-20)


### Features

* **web:** add custom module icon for pdf-toolkit ([#760](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/760)) ([9ed35cb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ed35cbd1d479ed08cfe6316853b0968a384190d))

# [1.97.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.5...v1.97.0) (2026-06-20)


### Bug Fixes

* **api:** degrade storage failures to 503 + lazy bucket-ensure ([#753](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/753)) ([af1819c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af1819c972ef562855123a57dcec16d14bf1945f))
* **api:** enforce user-block on send + validate addMember scope + document mfa floor ([#727](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/727)) ([#757](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/757)) ([fc4d042](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fc4d04266d0894f927989692bb9c8377e5618cd2))
* **api:** return 4xx (not 500) on invalid input + correct error labels ([#749](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/749)) ([a46e30a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a46e30ada28792c86e38450cc209d9a8201c2595))
* **api:** tolerate unpopulated multipart body in idempotency interceptor ([#752](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/752)) ([e8f4a73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8f4a7313b1061bac74b19352669d0830bdf474a))
* **web:** a11y accessible names + form error wiring + login i18n ([#750](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/750)) ([e415051](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e4150517ec1879f70cc886bfee2302114df592d4))
* **web:** never stack the changelog and onboarding tour on first login ([#740](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/740)) ([#754](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/754)) ([3e74d9c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3e74d9ce8941e79bda45f968d7652a19fa980999))
* **web:** render single-brace ICU i18n placeholders + a11y/i18n batch ([#751](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/751)) ([e473927](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e4739278068c75afb094c62afa407305a5e0b435))


### Features

* **web:** surface EU-sovereignty + AI-trust differentiators on the landing ([#756](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/756)) ([095d70b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/095d70b64ad2d35629a73554de06e521b39f130d))

## [1.96.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.4...v1.96.5) (2026-06-19)


### Bug Fixes

* **ci:** correct Trivy image gate to AgDR-0140 CRITICAL-only — unblocks backend deploy ([#718](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/718)) ([be04319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be043198a0a0281ae3795246b33e6b13a766bf18)), closes [#6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/6) [#685](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/685) [#691](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/691) [#707](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/707)

## [1.96.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.3...v1.96.4) (2026-06-19)


### Bug Fixes

* **contacts:** unblock frontend staging deploy — e2e mock + visual baseline ([#716](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/716)) ([132e344](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/132e34455a9872a4ec472e0d445438b69cfa0aa1)), closes [#499](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/499) [#694](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/694)

## [1.96.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.2...v1.96.3) (2026-06-19)


### Bug Fixes

* **ci:** unblock api staging deploy — collection.service.ts max-lines suppression ([#715](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/715)) ([b7d9af5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b7d9af5f926dc7809d673a27663a0160c974c1e6)), closes [707/#712](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/712) [#713](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/713)

## [1.96.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.1...v1.96.2) (2026-06-19)


### Bug Fixes

* **restic:** exclude LUKS volume container from host backup ([#481](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/481) regression) ([#714](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/714)) ([5d207b8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d207b8aa0463bd382528aa1c49250e729372cc0))

## [1.96.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.96.0...v1.96.1) (2026-06-19)


### Bug Fixes

* **undo-redo:** repair scope/REST wiring + extend coverage (AgDR-0197/0231/0225) ([#710](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/710)) ([e243a1a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e243a1ac2dbae70a425151773d37abeeee0371cf))

# [1.96.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.95.2...v1.96.0) (2026-06-18)


### Bug Fixes

* **collection:** [#705](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/705) make system reference catalogs immutable to tenants ([#707](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/707)) ([714f8b0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/714f8b0438f6402303b189b940f580a07da6c0e9))
* **ux:** [#463](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/463) Bucket C — apply + vendor AgDR-0241 UX quality baseline ([#711](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/711)) ([2cf9336](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2cf93362b3a9766df2e6d3fd415b274ccf6de8dc))


### Features

* **atlas:** [#706](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/706) complete fork-to-edit — two-state catalog model ([#712](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/712)) ([e6f30e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6f30e5ae6c5c5a2e98b8f83ad11189c54fd3061))
* **web:** virology module custom violet icon ([#704](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/704)) ([af3c95b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af3c95b5b25f7801048953896dcfbd2c53911c18))

## [1.95.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.95.1...v1.95.2) (2026-06-18)


### Bug Fixes

* **backup:** postgres-backup cron job lost the DB password ([#709](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/709)) ([360bcfd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/360bcfd20da5cb249ca6d18bca63562f62c3603c))

## [1.95.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.95.0...v1.95.1) (2026-06-18)


### Bug Fixes

* **ux:** [#463](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/463) — restore remaining French accents across the UI ([#702](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/702)) ([0d4aa51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d4aa51338ce112a0d8909222781467e915478ae))

# [1.95.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.94.1...v1.95.0) (2026-06-18)


### Features

* **deploy:** [#481](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/481) LUKS2 encryption-at-rest impl (OKMS boot-unlock) ([#699](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/699)) ([e3d3e56](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e3d3e56bf405b72126ee596f56b68873c3afed72))

## [1.94.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.94.0...v1.94.1) (2026-06-18)


### Bug Fixes

* **deploy:** [#635](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/635) coturn — drop -n + pin --relay-ip (prod-validated) ([#697](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/697)) ([6b874d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6b874d6a4b1ad91089c75eff5cd5cb1d29bcebbe))

# [1.94.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.93.0...v1.94.0) (2026-06-18)


### Features

* **deploy:** [#635](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/635) coturn TURN relay (compose service + turnserver.conf) ([#696](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/696)) ([d6d8636](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d6d8636415346a01e5cb8865ef2919d8c1dad264))

# [1.93.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.92.0...v1.93.0) (2026-06-18)


### Features

* **video-call): #635 coturn TURN credentials + docs(agdr:** runner caps & backup WORM corrections ([#695](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/695)) ([09b7d93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/09b7d932f8fb9de448132b11d41707da3dbd922c)), closes [#635](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/635)

# [1.92.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.91.0...v1.92.0) (2026-06-18)


### Features

* **video-call:** [#635](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/635) self-hosted coturn TURN with ephemeral HMAC credentials ([#694](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/694)) ([d464420](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d464420242e2f73adb4a64d9624c7a2e0e552d25))

# [1.91.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.90.0...v1.91.0) (2026-06-18)


### Features

* **inspection:** C2PA / ISO 22144 Content Credential on the sealed export ([#487](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/487)) ([#691](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/691)) ([58668ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/58668ef5adcf78e1f2f749570103caa6dcbb97a4))

# [1.90.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.89.1...v1.90.0) (2026-06-18)


### Bug Fixes

* **ux:** [#463](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/463) mechanical UX quick-wins (i18n accents, a11y, reset CTA) ([#690](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/690)) ([46c00b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/46c00b14fed865eb5d99d03ecfedd3e3495b7705))


### Features

* **atlas:** expose reference catalogs as forkable system collections ([#656](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/656)) ([#685](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/685)) ([1ac4bdb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1ac4bdb7d7bdc560e822de65980851cda523fc30))

## [1.89.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.89.0...v1.89.1) (2026-06-18)


### Bug Fixes

* **security:** multer >=2.2.0 CVE + SeaweedFS per-service S3 least-privilege identities ([#403](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/403)) ([#687](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/687)) ([ffb8d25](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ffb8d254d0b96ec2876af2817e5a68f19b2fa1f1))

# [1.89.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.88.4...v1.89.0) (2026-06-17)


### Bug Fixes

* **ux:** [#463](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/463) quick-wins — annotation colour label + default-collection slug leak ([#686](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/686)) ([11132dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/11132dda89865a6944491b506f92023473f83b78))


### Features

* **pdf-toolkit:** in-app PDF module (beta) — backend + frontend, merge/split ([#673](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/673)) ([#677](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/677)) ([64752c9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/64752c90e87ed9b70652071b67ddd04bc72c7b8c))

## [1.88.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.88.3...v1.88.4) (2026-06-17)


### Bug Fixes

* **grafana:** drop tracesToMetrics forward-ref that breaks provisioning ([#681](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/681)) ([#682](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/682)) ([4c41d9a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4c41d9a94e5f8f0c34e5792dd50fd73498d00864))

## [1.88.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.88.2...v1.88.3) (2026-06-17)


### Bug Fixes

* **deploy:** wire container secrets to Docker Compose file-mounts ([#666](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/666)) ([#680](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/680)) ([69142d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/69142d61fdbe76bd4048bb429fcaa16c14097bf6))

## [1.88.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.88.1...v1.88.2) (2026-06-17)


### Bug Fixes

* **ci:** add ttlSecondsAfterFinished + scalingStrategy to KEDA ScaledJob ([#676](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/676)) ([5c4dde7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5c4dde7657122c089fd92201095a06dce56f6cc4))

## [1.88.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.88.0...v1.88.1) (2026-06-17)


### Bug Fixes

* **ci:** unblock CI/lint + CI/fitness (baseline lint debt + regenerate stale indexes) ([#678](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/678)) ([897d1ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/897d1ca55d759f9232779595ef2d7f6e31bba05e))

# [1.88.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.87.0...v1.88.0) (2026-06-17)


### Bug Fixes

* **deploy:** isolate staging onto its own .env.staging ([#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)) ([#670](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/670)) ([15ebbae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/15ebbae2886e5b9c4b05e274e1d045c36ec7b76b))


### Features

* **ci:** activate self-hosted Renovate runner ([#625](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/625)) ([#667](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/667)) ([2dd725c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2dd725c05321db8fc706f28a8bf94782fe06a852))

# [1.87.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.86.0...v1.87.0) (2026-06-17)


### Bug Fixes

* **phylogeny:** render all roots + guard parent edges vs cross-tree/cycles ([#637](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/637)) ([#668](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/668)) ([2ba26e3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ba26e38406da9c0e21412af175c701ed389b85c))


### Features

* **inspection:** PDF rendering of the sealed evidence bundle ([#478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/478)) ([#669](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/669)) ([20f35fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/20f35fb20b83e9a4fb335ed6ecc4bd15fbcc7e70))

# [1.86.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.85.0...v1.86.0) (2026-06-17)


### Features

* **atlas:** [#655](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/655) Stage 0 — open `source` provenance tag on ViralStrain (LOCAL-0046) ([#663](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/663)) ([97e61c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97e61c4fc6b46a47f27d89d378efe5c04873782b)), closes [#662](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/662) [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)
* **sop,validation:** [#477](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/477) re-auth e-signature on SOP + QualityValidation approval ([#662](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/662)) ([1eb3d02](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1eb3d0231619f05c02daaa31861d5969d465aee4)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)

# [1.85.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.84.0...v1.85.0) (2026-06-17)


### Features

* **notebook:** [#477](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/477) re-auth e-signature endpoint for notebook entries ([#661](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/661)) ([798baa2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/798baa2d9e0af3417561568a182dd5c713966740)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)
* **notifications:** real-time SSE push — EventEmitter2 trigger + replayable Valkey outbox ([#109](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/109)) ([#649](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/649)) ([1190788](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1190788645fe670dd61f560a4d47c6f0de2a287c)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)
* **virology:** [#628](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/628) Munin Atlas virology module (backend + frontend) ([#659](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/659)) ([e8c9961](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8c9961b469a7ddeac8f1663b87273e46899990d)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)

# [1.84.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.83.0...v1.84.0) (2026-06-17)


### Features

* **ai:** finish L1 resolver — search/compare kinds + bottom-panel answer ([#632](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/632)) ([#653](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/653)) ([59abca9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/59abca98ef72d135eaee835afd0eb20c9395c690)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)
* **virology:** ViroDB reference-strain ingestion script ([#630](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/630)) ([#652](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/652)) ([f219624](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f21962403e905daf3c69ad508d6a61258667903e)), closes [#399](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/399)

# [1.83.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.82.2...v1.83.0) (2026-06-16)


### Features

* **codegen:** [#490](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/490) derive default editable-field map from OpenAPI contract ([#660](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/660)) ([e81ad4b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e81ad4b049e3c4b6d28e761c3996b2ed6d7ebae0))
* **notifications:** domain emitters routing through the canonical writer ([#626](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/626) pt2) ([#650](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/650)) ([e8ce9f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8ce9f64994faefdc588ca3e867b6d741a92228f))

## [1.82.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.82.1...v1.82.2) (2026-06-16)


### Bug Fixes

* **audit:** entity-grained recordActivity on sub-entity mutations ([#179](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/179) residual) ([#651](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/651)) ([d544dd2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d544dd23fea9c8f7258ed40a180a53c6c66ba0fc))

## [1.82.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.82.0...v1.82.1) (2026-06-16)


### Bug Fixes

* **deploy:** implement missing Ansible roles common/docker/app ([#398](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/398), AgDR-0102) ([#646](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/646)) ([ae0b1c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ae0b1c7713e7c2e6bd30f0d409e55030dd0dc452))

# [1.82.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.81.0...v1.82.0) (2026-06-16)


### Features

* **api:** ViralTaxon + ViralStrain Prisma models (ICTV 15-rank, Baltimore) ([#629](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/629)) ([#644](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/644)) ([ba80e6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ba80e6daa7d3992bcdc4a74754b8be1b2aae7906))

# [1.81.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.80.1...v1.81.0) (2026-06-16)


### Bug Fixes

* **deploy:** add AIDE file-integrity cron to host-baseline ([#402](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/402), AgDR-0180 CC7.2) ([#643](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/643)) ([c209bf9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c209bf954c0dfe4c82ea74cf52d28abf0227dd05))
* **video-call:** mirror local self-tile ([#633](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/633)) + caller name claim ([#634](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/634)) ([#640](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/640)) ([34e6d38](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/34e6d381b064a49f1b651100f398448447b7f52d))


### Features

* **notifications:** canonical NotificationService writer + mail routed through it ([#626](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/626) pt1) ([#641](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/641)) ([4188763](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4188763aea925be647da3b35600a0d12a6e78a5f))

## [1.80.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.80.0...v1.80.1) (2026-06-16)


### Bug Fixes

* **agdr:** green main fitness — regenerate stale indexes + AgDR-LOCAL-0044/0045 conformance ([#639](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/639)) ([9332ec7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9332ec797d7287a0d9ea8fd1927c52b840052b82))

# [1.80.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.79.0...v1.80.0) (2026-06-15)


### Features

* **ai:** enforce EU-only inference boundary via server-authoritative model allowlist ([#480](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/480) Part A) ([#618](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/618)) ([8d84d4b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8d84d4b00dcdffcedc05bcfaea4ffd77f13acb63))

# [1.79.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.5...v1.79.0) (2026-06-15)


### Features

* **quickshare:** entity-grained audit trail via BaseCollectionService ([#179](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/179)) ([#623](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/623)) ([4acae93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4acae93a9bc8ac92621733679a6b6feb6ab394f2))

## [1.78.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.4...v1.78.5) (2026-06-15)


### Bug Fixes

* **deps,ci:** clear SCA HIGH gate (6 advisories) + drop pnpm/action-setup registry flake ([#617](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/617)) ([fb1081f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fb1081fd4553baabb7f7ea499e014b5aabbe4688)), closes [#496](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/496)

## [1.78.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.3...v1.78.4) (2026-06-15)


### Bug Fixes

* **docker:** apk upgrade web runtime image to clear base openssl CVE-2026-45447 ([#614](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/614)) ([#615](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/615)) ([420d97b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/420d97b5057188bfd4175f6b423d3f1aba22ded3))

## [1.78.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.2...v1.78.3) (2026-06-15)


### Bug Fixes

* **docker:** restore --config.strict-peer-dependencies=false in api prod-deploy ([#613](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/613)) ([6bde7da](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6bde7daaad25e26292c7912d8dccb61f2fae843e))

## [1.78.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.1...v1.78.2) (2026-06-15)


### Bug Fixes

* **ci:** trigger api-deploy on deploy/dockerfiles changes ([#612](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/612)) ([38ce176](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/38ce17627297aaff4c9055864795f5c8b0d8899f))

## [1.78.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.78.0...v1.78.1) (2026-06-15)


### Bug Fixes

* **docker:** apk upgrade api runtime image to clear base openssl CVE-2026-45447 ([#611](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/611)) ([ce203bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce203bd3e140b4da36f747066441af212833a5b1))

# [1.78.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.77.1...v1.78.0) (2026-06-15)


### Features

* **metadata-vacuum:** nightly job to soft-delete dangling cross-module refs ([#110](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/110)) ([#610](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/610)) ([18dbf7b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18dbf7b8abd033633c578bb83c8069f4181de6c7))

## [1.77.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.77.0...v1.77.1) (2026-06-14)


### Bug Fixes

* **ci:** bake pnpm into the runner image to kill the registry self-download flake ([#600](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/600)) ([#609](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/609)) ([975da18](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/975da1876b9ed77441345539c6e80095678a66f9))

# [1.77.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.76.0...v1.77.0) (2026-06-14)


### Features

* **microplate:** record entity-grained audit on restore ([#179](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/179)) ([#608](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/608)) ([7e74616](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7e74616bd0bc4c2378f7ffb9bef8d4bf97034e19))

# [1.76.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.75.2...v1.76.0) (2026-06-14)


### Features

* **deploy:** add grafana alloy log collector, wiring logs into loki ([#396](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/396)) ([#607](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/607)) ([a9e0b76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9e0b76dedd15f48f34b28064396d30c4763484a))

## [1.75.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.75.1...v1.75.2) (2026-06-14)


### Bug Fixes

* **backup:** route backup health alerts through Prometheus, not dead GlitchTip ([#405](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/405)) ([#604](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/604)) ([e787f1f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e787f1ff5c85595321ff234a5ff0a3e61b53d390))

## [1.75.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.75.0...v1.75.1) (2026-06-14)


### Bug Fixes

* **ci:** enforce Lighthouse perf+a11y floors per AgDR-0142 ([#357](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/357)) ([#602](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/602)) ([77b8b6f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/77b8b6f2646c997ac9abbe6ec584558f6aedc9c5))

# [1.75.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.74.3...v1.75.0) (2026-06-14)


### Features

* **audit:** entity-grained recordActivity for meeting + microplate ([#179](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/179) Tier A) ([#601](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/601)) ([93020dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/93020dd5dde762e28e824cc7bae99293e02b0c2d))

## [1.74.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.74.2...v1.74.3) (2026-06-14)


### Bug Fixes

* **ci:** drop redundant setup-node, use baked runner Node 24 ([#496](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/496)) ([#598](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/598)) ([e7ef743](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e7ef743eb3b42a62e8f2c43bd85623ba7a7cb38e))

## [1.74.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.74.1...v1.74.2) (2026-06-14)


### Bug Fixes

* **ci:** pin workflow actions to commit SHAs + zizmor hash-pin ([#406](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/406)) ([#597](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/597)) ([794af7d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/794af7d5dfc2f3a8fa831a13d2bb474ef49b9f5e))

## [1.74.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.74.0...v1.74.1) (2026-06-14)


### Bug Fixes

* **hooks:** fast pre-push (gitleaks range scan) + AgDR-0013 rewrite ([#424](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/424)) ([#596](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/596)) ([2e15f8c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2e15f8cc9294cbd92d0c01f0b5b5070978dc1311))

# [1.74.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.5...v1.74.0) (2026-06-14)


### Features

* **perms:** gate .opencode/skills edits at ask (AgDR-0162) ([#595](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/595)) ([54f4543](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/54f4543bb449fc6aec9578dae3f2975b9a1f9775))

## [1.73.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.4...v1.73.5) (2026-06-14)


### Bug Fixes

* **skills:** /autofix trunk-based + commands self-discover ([#423](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/423), [#427](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/427)) ([#594](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/594)) ([0f45ce4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0f45ce4a551fca75613192404ec800234afa7916))

## [1.73.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.3...v1.73.4) (2026-06-14)


### Bug Fixes

* **agdr:** real Wayback Archived timestamps across 27 AgDRs ([#389](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/389)) ([#593](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/593)) ([42eaf0a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/42eaf0a3dd4a1a9211f324ee179e1812de12e26f))

## [1.73.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.2...v1.73.3) (2026-06-14)


### Bug Fixes

* **ci:** split deploy-conformance Layer 3 into a schedule-only workflow ([#592](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/592)) ([2c872ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2c872ca18e08da09107599cf076bc8abc4d77330))

## [1.73.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.1...v1.73.2) (2026-06-14)


### Bug Fixes

* **agdr:** de-fabricate AgDR-0089 — OVH S3 Object Lock not Hetzner ([#368](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/368)) ([#591](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/591)) ([2cda840](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2cda840c199f5f77b6f2befba3d1d6707684d69c))

## [1.73.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.73.0...v1.73.1) (2026-06-14)


### Bug Fixes

* **skills:** forge issue ops use tea/REST not gh ([#422](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/422), [#431](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/431)) ([#590](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/590)) ([9b403ce](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9b403ce18fe815274d95e8580d2d490438e8d691))

# [1.73.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.5...v1.73.0) (2026-06-14)


### Features

* **lint:** enforce AgDR-0025 Sandi-Metz complexity family via suppressions ratchet ([#186](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/186)) ([#587](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/587)) ([2a8fc0b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2a8fc0bf7d71af91801635058f103c8d126ba6b8))

## [1.72.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.4...v1.72.5) (2026-06-13)


### Bug Fixes

* **references:** type field via the label system — LabelSelect + seeded labels ([#285](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/285)) ([#584](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/584)) ([ca37faf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ca37faf2733cbaac5d33deeddf4d7f510501aa4d))

## [1.72.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.3...v1.72.4) (2026-06-13)


### Bug Fixes

* **agent-config:** correct scaffold substitution — verification commands target real ports ([#427](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/427)) ([#583](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/583)) ([254b98a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/254b98af91887d1d8ebb4c5cd12f0227e2ed65f1))

## [1.72.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.2...v1.72.3) (2026-06-13)


### Bug Fixes

* **docs:** make the AgDR-0200 lychee link gate real — install in CI + scope + fix links ([#419](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/419)) ([#582](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/582)) ([559d45b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/559d45b61886022fc159353cad102a97dfdccfd8))

## [1.72.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.1...v1.72.2) (2026-06-13)


### Bug Fixes

* **docs:** repair docs-quality gate — frontmatter + llms.txt + governance-index ([#580](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/580)) ([6ea5851](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6ea585118439e2ec360dc94f1a997df23e63218a))
* **security:** bump docs-site esbuild to 0.28.1 (GHSA-gv7w-rqvm-qjhr HIGH) — greens trivy-fs ([#581](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/581)) ([ff80cc9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ff80cc96149bce7d424f2d32bf5b356b1474dec7))

## [1.72.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.72.0...v1.72.1) (2026-06-13)


### Bug Fixes

* **fitness:** skill-discipline glob hits dot-dir skills; meta-guard covers gen/run ([#428](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/428), [#184](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/184)) ([#576](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/576)) ([9fa42c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9fa42c4e95a0ae43d94dbdaa0498bee44e269a2d))

# [1.72.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.71.0...v1.72.0) (2026-06-13)


### Features

* **ci:** trivy vulnerability gate on fixable high/critical CVEs ([#408](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/408)) ([#573](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/573)) ([0d33148](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d33148257b04dc93707dcd66d8baf5ba9f85ee2))
* **fitness:** brand-SVG cruft gate — the recurring SVGO step ([#355](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/355)) ([#575](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/575)) ([54c5ff1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/54c5ff1456647ddd56995c056345d000ac363776))

# [1.71.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.70.0...v1.71.0) (2026-06-13)


### Bug Fixes

* **api:** audit-trail correctness — batch payload, fire-and-forget, failed-op recording ([#196](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/196) [#197](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/197) [#198](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/198)) ([#532](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/532)) ([342879d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/342879dce2a45fc1aed16927f388e3f49a97e9d1))
* **api:** bounded pagination + required search query on /users ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458)) ([#548](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/548)) ([2aac7a8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2aac7a87dbbe1aac67af83c4ce391dd79cc9cc71))
* **api:** classify SOP self-approval as 403 ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458)) ([#550](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/550)) ([58e22c0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/58e22c08ffbe6b05bf2df9e0c9f9a3ebaa778d01))
* **api:** e2e specs validate with the prod Zod pipe ([#253](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/253)) ([#536](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/536)) ([cb0bd98](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cb0bd98d77021800bb8f7f0115d4e0f15a2162c1))
* **api:** enforce label uniqueness per (module, category, owner) ([#228](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/228)) ([#518](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/518)) ([ed23952](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ed23952db9c2c9b2fea3fd73014546bd6c2ed0a2))
* **api:** fail-closed Basic-auth on /metrics (pentest [#465](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/465)) ([#567](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/567)) ([4797e2c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4797e2cef378ef2a02ea975407ba6b4a7c260c45))
* **api:** map 405/413/415 client errors to RFC 9457 codes ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458), [#432](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/432)) ([#555](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/555)) ([010c40f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/010c40f9192ff497194ab11c572ae98e8a25ef7d))
* **api:** mask owner PII on the public quickshare view route ([#454](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/454)) ([#510](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/510)) ([d9a761f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d9a761fd489bff2fae8b83805f850a2c1a0c4194))
* **api:** note image upload returns 200 to match contract ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458)) ([#556](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/556)) ([0f0fcbe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0f0fcbe7dcf5bfb972a6aa54630de2fe1a7a6f65))
* **api:** rate-limit revoke-session + 30-min idle timeout ([#194](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/194), [#195](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/195)) ([#513](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/513)) ([05a2ee2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/05a2ee2d2f18cedf4b5aaa46977f652e6302e08d))
* **api:** reject reversed reservation date ranges ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458)) ([#549](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/549)) ([905b349](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/905b349806bd78dd04a564a4f2d588bcc7e23f23))
* **api:** report effective capped page size in mail paging meta ([#458](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/458)) ([#551](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/551)) ([42b1e5f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/42b1e5f82b6f9cb27471bd7b9e80f6ba015c66d6))
* **api:** storage-location → LOCAL-0032 collection lifecycle ([#243](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/243), [#258](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/258)) ([#524](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/524)) ([916d78c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/916d78c8880fb1aff563487ac26280627c8b9fbb))
* **api:** unblock org invite lifecycle + admin-gate org creation ([#231](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/231), [#233](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/233)) ([#516](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/516)) ([bc41a51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bc41a511471f0626b25be87fc58f537770d3032f))
* **ci:** blocking can-i-deploy gate + Semgrep minimal-ruleset SARIF ([#410](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/410), [#415](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/415)) ([#570](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/570)) ([b13c45c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b13c45c9fa6aada31319916e25b73187b6088421))
* **ci:** frontend deploy rollback restores the previous image tag ([#412](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/412)) ([#571](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/571)) ([e6c32fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6c32fbcf32966f7d7d16fda5a6657e3fc3581a4))
* **ci:** scope layer3 conformance snapshot to deployed ols* services ([#495](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/495)) ([#547](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/547)) ([63d452a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/63d452a77a1619062be49e7e6687c4cd9b2c6d29))
* **ci:** tag deploy images :main not the forbidden :latest ([#407](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/407)) ([#558](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/558)) ([d49cd86](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d49cd86605f3be390edf68ed7552ff1bf7491831))
* **deploy:** backup image postgres 16→17 to match the server ([#192](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/192)) ([#515](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/515)) ([a13ff4f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a13ff4f4a48b4b6914910334231f5b6e2136417f))
* **deploy:** rollback.sh uses the Forgejo registry, not ghcr.io ([#401](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/401)) ([#541](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/541)) ([0bfbb59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0bfbb5973eaf7b9dfe2c95dcd377f5243085e6ad))
* EntityLink scoped-verify fixes — array-query 500, dead code, LOCAL-0037 §4 ([#469](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/469)) ([#537](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/537)) ([3b686fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b686fd6ef81f107f3e8689b04d34a0c74950809))
* **fitness:** wire 5 unwired generator/coverage verifiers + refresh outputs ([#569](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/569)) ([dec45a5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dec45a581521b9d4002ae73079d19b83be32df45))
* **web:** accessible names + ARIA state for icon-only controls ([#264](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/264), [#283](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/283), [#309](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/309), [#317](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/317), [#327](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/327), [#340](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/340)) ([#519](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/519)) ([76cf763](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/76cf76367f5f14536f45ffe4e8b89a39faa87e8d))
* **web:** adopt jsx-a11y strict preset with documented deviations ([#334](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/334)) ([#538](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/538)) ([168d5b6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/168d5b6570c22df7741f95bdd3dfa8d0eb3b7305))
* **web:** announce auth status + reduced-motion residual demo loops ([#344](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/344), [#343](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/343), [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347)) ([#520](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/520)) ([6ccd336](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6ccd336a95c1b850accf0f8abc9ed8aa4b0b0fe5))
* **web:** associate compose-dialog labels with their controls ([#275](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/275)) ([#535](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/535)) ([6d6355b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6d6355bf4217d6c96c6459b5f3b4c9c01c0a3914))
* **web:** confirm shell-mode change from every profile-switch entry point ([#351](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/351)) ([#526](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/526)) ([6091d61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6091d612443708730d0e5384bffb502bca568896))
* **web:** de-nest filters-panel tab controls (no button-in-button) ([#314](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/314)) ([#521](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/521)) ([6484d21](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6484d213e68aca6695ccf3078e1e43753a44901d))
* **web:** focus trap for the hand-rolled collection-settings mobile dialog ([#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328)) ([#525](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/525)) ([68d5b01](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/68d5b0174bd0dc1c098169526832208e580b27af))
* **web:** keep chat back button visible across the compact band ([#266](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/266)) ([#531](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/531)) ([ecd64fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ecd64fe34e00a4e88db64f624e8c848bd3e00b39))
* **web:** notebook create form no longer offers non-DRAFT status ([#483](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/483)) ([#512](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/512)) ([66feef4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/66feef405f0f7611f13293a1ad808bf6d913f686))
* **web:** notebook entry templates are locale-aware ([#276](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/276)) ([#523](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/523)) ([b911b46](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b911b465701500c66c13cc16190f165dbf5c764d))
* **web:** notes color filter + badge use UPPERCASE NoteColor values ([#277](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/277)) ([#517](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/517)) ([d0a777b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0a777b281e567ab60c4b89fd6ac991d699d516a))
* **web:** object-safe panel title fallback fixes guest /settings crash ([#459](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/459)) ([#511](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/511)) ([467acd3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/467acd3410f8281c16a1dedc56d5aa05e1070d4c))
* **web:** resolve notes activity-panel id from the registry ([#304](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/304)) ([#530](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/530)) ([96f9b5a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96f9b5aff614387655abe62f166fc28b65b06bf6))
* **web:** restore HTML security headers + honest reset-password errors ([#356](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/356), [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338)) ([#514](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/514)) ([274f974](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/274f97467dc5d04e1c5efbc60bf9d8b4c78d8052))
* **web:** share one peer-connection map across useVideoCall mounts ([#297](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/297)) ([#534](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/534)) ([7abc9a1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7abc9a1c6bb32bd6115453bd04cc8c0c7b9cf820))
* **web:** signets use the canonical entity slug across all six modules ([#284](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/284) [#289](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/289) [#290](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/290) [#291](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/291)) ([#528](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/528)) ([996bf9c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/996bf9c391507a2f1ea303adea14c25bb0baebb9))
* **web:** storage undo/redo command recording + surfaced delete failures ([#292](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/292) [#293](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/293)) ([#529](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/529)) ([f792eca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f792ecae601b5c49963b7a73328d794c88952f58))
* **web:** version file download URL + favourites read keyed on entity slug ([#268](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/268), [#320](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/320)) ([#522](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/522)) ([4f80a5c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4f80a5c80563fb10c735a54bbf851e882748a30d))


### Features

* **ai:** journal in-product AI actions with actorType=AI ([#486](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/486)) ([#564](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/564)) ([050ef02](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/050ef022347fa2ba6500eb5eb26ddd29bf37b82e))
* **api:** audited site-admin PRO-provisioning endpoint ([#479](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/479)) ([#542](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/542)) ([af8ad11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af8ad114f403ac02a522883e324f4269bbc5ea27))
* **api:** backend Crossref/DataCite DOI adapter — no more browser→crossref ([#286](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/286)) ([#539](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/539)) ([5ddd5a3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5ddd5a338715e233aec2ef4d45331fb172bedd49))
* **api:** cross-notebook "to sign" review-queue endpoint ([#482](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/482)) ([#544](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/544)) ([81bd0dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81bd0ddd6a924a3f8cda8d06ff6760cb94bcc106))
* **api:** inspection-readiness score endpoint — slice 2 ([#478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/478)) ([#560](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/560)) ([a36ccc8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a36ccc89d32303817a789275a7ffd7f080dfdc02))
* **api:** org-scoped audit-review endpoint — inspection slice 1 ([#478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/478)) ([#559](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/559)) ([7942f4c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7942f4c2adf9e55883cab5d9c431f543c90aff0a))
* **fitness:** soft-delete no-leak verifier (AgDR-0067 §6 read paths) ([#111](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/111)) ([#557](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/557)) ([15845e2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/15845e245f12326e6a68a53c8be444b70beedb64))
* **inspection:** explicit aiGenerated marker on the sealed export ([#489](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/489)) ([#566](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/566)) ([0ffc6ff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0ffc6ffcd24664c21da1f3a72483a39ef31acaa7))
* **inspection:** sealed hash-chain-verifiable evidence export ([#478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/478)) ([#562](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/562)) ([123957b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/123957bc5ac3e5412b6f7285938d374d12dde82d))
* **signatures:** regulated e-signature mechanism foundation ([#489](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/489)) ([#565](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/565)) ([a67a2c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a67a2c7b0711503b2adc14bb33d67197781a3b0b))
* **web:** cross-notebook "to sign" inbox — closes the notebook compliance UI ([#482](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/482)) ([#545](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/545)) ([916fa33](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/916fa33893fadf96f83e37ecbcbcccdd012a8ab5))
* **web:** four-eyes signing lifecycle actions in the notebook entry panel ([#482](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/482)) ([#543](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/543)) ([fd34288](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fd34288cebd887eb6cb4d74dc03de0ce9c36af33))
* **web:** inspection-evidence screen — readiness + audit-review ([#478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/478)) ([#561](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/561)) ([f1c2c34](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f1c2c343d8524c7bc49f2a92d34a6beeacea75a8))
* **web:** keyboard reorder for editor tabs + sidebar panels ([#307](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/307)) ([#540](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/540)) ([1e28702](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1e2870227c6e487fa6ee15f6725af645cd060f97))
* **web:** signet items as a parent→child drill-down page ([#169](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/169)) ([#546](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/546)) ([543df94](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/543df948e4eeb1282d6ede3d30782f8bad67c78f))

# [1.70.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.69.2...v1.70.0) (2026-06-12)


### Features

* **api:** gate collection fork + team-sharing behind PRO (AgDR-LOCAL-0028) ([#508](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/508)) ([0ad22cd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0ad22cd939418fd678f067d6b333fd768418cab7))

## [1.69.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.69.1...v1.69.2) (2026-06-12)


### Bug Fixes

* **web:** opaque controls & banners over the grid + glass-frosted enforcement (AgDR-0037) ([#506](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/506)) ([cc896a6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc896a62ddf40289779eec497ad180231e93b95b))

## [1.69.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.69.0...v1.69.1) (2026-06-12)


### Bug Fixes

* **web:** settings panel docks via the shell + button fill/overflow ([#505](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/505)) ([e26e8a4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e26e8a4ca3324cb953ac178c3f74c19ec19b87e3))

# [1.69.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.68.1...v1.69.0) (2026-06-12)


### Features

* **web:** apply-direct save semantics across settings surfaces (AgDR-0202) ([#503](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/503)) ([0529ddf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0529ddf25aa37607c30b5fec836eb2b98ab87fd5))

## [1.68.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.68.0...v1.68.1) (2026-06-12)


### Bug Fixes

* one-click sidebar collapse from the drilled category view + staging-reset account runbook ([#501](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/501)) ([a71e4ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a71e4ec00a4fa94125c795b09af189301150abf2))

# [1.68.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.67.0...v1.68.0) (2026-06-12)


### Features

* **api:** collection sharing propagates to records — org-owned container ([#475](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/475)) ([33c552e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/33c552ed088857df2120bd78449f283ca2bd85cb))
* **web:** collection members & duplicate UI + universal selector affordance ([#475](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/475)) ([faeb2bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/faeb2bdfcc8e01ab2078daae6d7333aa4e5ac13f))

# [1.67.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.66.0...v1.67.0) (2026-06-12)


### Bug Fixes

* **ci:** restore the AgDR-0117 visual gate in the e2e job ([458d55f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/458d55f961edd03028510ddc583e63a659ad18a8))


### Features

* **e2e:** wire AgDR-0238 — Playwright Test Agents + skill graduation rule ([55f4691](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/55f4691db063376ccbd85c4d21ae13888af2ad67))


### Reverts

* **deploy:** drop the stopgap registry-prune script — native AgDR-0196 rule now configured ([0686a7b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0686a7b27b7b0c80d5f81c53b043c61f599359c2))

# [1.66.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.65.0...v1.66.0) (2026-06-12)


### Bug Fixes

* **db:** make the org cutover DROP INDEXes IF EXISTS ([48e2442](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/48e2442189152792c894a7e7be3dee509fdfa649))


### Features

* **deploy:** weekly Forgejo container-registry retention script ([f3948da](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3948da319445d92e4151fa72b402f3034bf2e7e))

# [1.65.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.64.0...v1.65.0) (2026-06-12)


### Bug Fixes

* **agent-config:** forge-client tea, AgDR refs, SSH deny variants, eslint versions ([#434](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/434)) ([bdf6bed](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bdf6bed95020f14224180fa8614d13da96eb7bc3))
* **api:** tighten DTO id/string validation to integer + non-empty ([#432](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/432) [#433](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/433)) ([c22f4c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c22f4c44d5a5b2d5fc4a5c1365532010c7d95a79))
* **ci:** clear the two chronic red gates inherited from the --no-verify merges ([93ea8b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/93ea8b5678f7000f7e6a26a5023bfc50da2c343c))
* clear OLS-local doc/deploy/ci/script MINEUR findings ([#434](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/434)) ([9d5b5a3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d5b5a3cb010db3e7c10eb60d280392171d7616e))
* clear OLS-owned config MINEUR findings ([#434](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/434)) ([524c59b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/524c59b95120a5e92ccb72950bbaeefe1185237e))
* **deps:** regenerate pnpm-lock for the eslint-config bumps from [#434](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/434) ([c8c572f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c8c572f35a3bf308741a9d27088b0c604d81b79b))
* **web:** live-UI defects from browser-test + ux-sweep ([#460](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/460) [#462](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/462)) ([f1a39d3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f1a39d3bc5a2b0e4c718b8d7474e7f09424956db))


### Features

* **api:** enforce SIGNED notebook-entry immutability at the DB layer (AgDR-LOCAL-0011) ([5aacfc0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5aacfc0220b6ca7fc70a6da1ddad330f38667642))
* **cell-culture:** in-cell editable name + click-to-edit affordance (AgDR-0202) ([aad62bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/aad62bdb642d2e3fd8c4eb11b5fe84d69e0e464e))
* **web:** centralize the in-view patch hook in createCrudHooks (AgDR-LOCAL-0021 §3a) ([f43ceb1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f43ceb11a43cf466d7dfb3c69aafe179d47e237e))
* **web:** contract-bound defineEditable + graph merge cleanup (AgDR-LOCAL-0021 §3a) ([a045944](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a04594437f39f58f0b15182b5d444bf0ceb0c7e2))
* **web:** drag-as-edit on calendar + gantt, and gated notebook in-cell editing (AgDR-0202) ([b3f9676](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b3f9676d566cdd35648ef43d0904954a491c6e80))
* **web:** draw edges in the graph view — onConnect creates an EntityLink (AgDR-LOCAL-0037) ([c6f7871](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c6f7871476d841c09ec2c1d81f4fdf8386164585))
* **web:** in-cell table editing — InlineFieldEditor + DataTableCell + buildFieldPatch (AgDR-0202) ([5d27ea9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d27ea9bc9550bb78f522f218fd39501a0af2c15))
* **web:** roll out in-cell editing of the primary field to 10 product modules (AgDR-0202) ([40d31a2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/40d31a2cea33c2000b3ebaa657b2ca63f97a5814))
* **web:** roll out in-cell editing to the remaining wire-able collection modules ([d0e5f2d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0e5f2db624609986148a49153680eb6832ed62f))
* **web:** unified onPatch in-view edit contract + editable descriptor (AgDR-LOCAL-0021 §3) ([7cf8cc9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7cf8cc944863d3d025163b8a2603a839e09f58fe))

# [1.64.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.63.0...v1.64.0) (2026-06-12)


### Bug Fixes

* **api:** bound query/param pipes — 500-on-bad-input → 400 across controllers ([e96c931](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e96c9318c452b1bad704dd9fe64dd63ca179d2cd)), closes [#435](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/435) [#436](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/436) [#437](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/437) [#438](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/438) [#439](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/439) [#440](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/440) [#441](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/441) [#442](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/442) [#443](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/443) [#444](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/444) [#445](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/445) [#446](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/446) [#447](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/447) [#448](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/448) [#449](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/449) [#450](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/450) [#451](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/451) [#452](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/452) [#453](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/453) [#455](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/455) [#456](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/456) [#457](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/457) [#467](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/467) [#468](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/468)
* **api:** canonical batch contract, messaging page envelope, unblock codegen ([50413a9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/50413a9ccde6f44e6c6ca5ed8b9ee06575ed5822)), closes [#215](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/215) [#236](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/236) [#250](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/250) [#258](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/258)
* **api:** cell-count BigInt floats, collection fork visibility + default-collection abuse ([2d6c6fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2d6c6fb4743eefbda3cec6d6be750d07a2cc5926)), closes [#217](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/217) [#218](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/218) [#221](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/221)
* **api:** clear ~22 MINEUR audit findings (batch 2/3, [#432](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/432)) ([41776aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/41776aaf002df44b21ae64866475883f78c0e555))
* **api:** clear 19 MINEUR audit findings (batch 3/3, [#432](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/432)) ([8da29dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8da29dcd15224c007c88669a816b8de2746db629))
* **api:** clear 24 MINEUR audit findings (batch 1/3, [#432](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/432)) ([b51008a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b51008a7a1e29e858e1339666244e6a62f29481b))
* **api:** close cross-owner data disclosure (IDOR) on owner-scoped FK refs ([8cd3032](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8cd3032933d8c6471c1b7440172cf31e14218597)), closes [#223](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/223) [#224](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/224) [#226](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/226) [#245](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/245) [#246](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/246) [#223](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/223) [#224](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/224) [#226](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/226) [#245](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/245) [#246](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/246)
* **api:** content-based file validation + complete GDPR Art.20 export ([e1cf01a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1cf01a19ea4044fb421e2bf421fff289b9020cf)), closes [#199](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/199) [#207](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/207)
* **api:** enforce ELN notebook-entry lifecycle (AgDR-LOCAL-0011, 21 CFR 11) ([62d30bf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/62d30bfec02a34d6d31fab438539c4e588d5a7f5)), closes [#234](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/234)
* **api:** extend audit-log append-only guard to TRUNCATE (AgDR-0136) ([2c08572](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2c08572418751e6758311439615a083d62aa3875)), closes [#252](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/252)
* **api:** harden password change, SMTP TLS, and org ownership authz ([4cb1a40](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4cb1a401d12941d8920a7990c206bf812edc36dd)), closes [#205](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/205) [#206](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/206) [#209](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/209) [#232](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/232)
* **api:** map budget linkedProjectId, redact token URLs, real shutdown drain ([1ea90e7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1ea90e75e39fa2b198f50ad90676a084bc463e27)), closes [#202](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/202) [#204](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/204) [#216](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/216)
* **api:** neutralise CSV formula injection via shared hardened helper ([b0627c1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b0627c151542a60ea7bb764b88af15f30b139a62)), closes [#251](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/251) [#239](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/239) [#227](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/227) [#227](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/227) [#239](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/239) [#251](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/251)
* **api:** opt the required POSTs into idempotency (AgDR-0078) ([8dee3f2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8dee3f2b918419a45da2262eb9b093dab6a62fb8)), closes [#229](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/229)
* **api:** org-scope SOP approval to close cross-tenant BOLA ([#247](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/247)) ([b8e079b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b8e079b0c7d81110e24bb35976836ce2e449e877))
* **api:** org-scope validation approve/reject (BOLA) + server-side reservation double-booking guard ([b23ed62](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b23ed621e8f3f504ff0fb05cfded6e0bff279e99)), closes [#247](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/247)
* **api:** record entity-grained audit on per-item mutations (LOCAL-0032) ([cede8fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cede8fbb316f9d31977492f67ced51ab98ae6b01)), closes [#211](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/211) [#212](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/212) [#213](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/213) [#214](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/214) [#222](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/222) [#225](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/225) [#235](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/235) [#237](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/237) [#238](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/238) [#240](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/240) [#241](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/241) [#242](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/242) [#248](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/248) [#249](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/249)
* **api:** ship email templates in build; cache fail-open + single-flight ([85d3c8a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/85d3c8a1e428eeeb10e1c53f7291700ac921a895)), closes [#200](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/200) [#203](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/203)
* **api:** storage-location code unique per owner, collision-resistant gen ([6c25a09](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6c25a09d8fa5cbc7a70546b6b90a87cb577126e8)), closes [#244](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/244) [#244](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/244)
* **api:** validate reservation FK ownership on create/update (BOPLA) ([03f949e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/03f949e0a4947aa42c70ee2f571670a54582b7fe)), closes [#464](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/464) [#464](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/464)
* **api:** wire collection ORGANIZATION visibility + canEdit write policy ([f9baf3f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f9baf3f3509f3c1339df978ed63f2185efe8fc89)), closes [#219](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/219) [#220](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/220)
* **auth:** public, throttled resend-verification ([#336](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/336)) ([d2aa737](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d2aa737d0906569aa69251d2f55bcedee2f28592))
* command palette registry-driven; glass tokens; ui provenance; doc sync ([0c7be2e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0c7be2e94c5facb30e4b251d73a3f737fab2cf5c)), closes [#300](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/300) [#304](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/304) [#333](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/333) [#352](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/352)
* **deploy:** restrict /health/deep by IP and extend the edge metrics block ([081a68a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/081a68a8373a9f447f3b0702c6a69aeaaf553705)), closes [#208](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/208) [#201](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/201)
* module-access service layer; working multi-select + derived filters ([bf58ae6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf58ae6e07969ea5ff822708c156d14f805bd35d)), closes [#230](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/230) [#269](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/269) [#270](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/270)
* project authz BOLA, broken public-link prefix, MFA recovery escape-hatch ([94ebafc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/94ebafca041fd41315b973d6cebac1d5c36e9e18)), closes [#189](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/189) [#190](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/190) [#191](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/191) [#189](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/189) [#190](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/190) [#254](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/254) [#191](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/191) [#193](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/193)
* stop LanguageTool public-cloud egress; invalidate support thread on reply ([5f92cce](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5f92cce8743fdec4e2b32b7131b8ee9f32017406)), closes [#210](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/210) [#301](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/301)
* stop wrong-password logout, non-idempotent retries, and 401 route loss ([ef7701b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ef7701b628392f4fdaf0687c8e0ca7abd3f0ad35)), closes [#461](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/461) [#255](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/255) [#257](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/257)
* video-call signaling + chat real-time + chat a11y/dialog ([018c49d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/018c49d7d33dbcaefdc70e3c8efec10d0b86177a)), closes [298/#299](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/299) [261/#262](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/262) [264/#265](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/265) [#260](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/260) [#261](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/261) [#262](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/262) [#263](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/263) [#264](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/264) [#265](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/265) [#297](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/297) [#298](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/298) [#299](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/299)
* **web:** accessible names on icon-only buttons (WCAG 4.1.2) ([c70db27](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c70db27359928b64e3b8b650a213222a8ea47acf)), closes [#259](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/259) [#267](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/267) [#271](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/271) [#272](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/272) [#273](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/273) [#274](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/274) [#279](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/279) [#280](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/280) [#281](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/281) [#287](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/287) [#288](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/288) [#294](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/294) [#295](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/295) [#302](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/302) [#324](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/324) [#325](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/325) [#329](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/329)
* **web:** app-wide reduced-motion + per-route document title (a11y) ([94bfeb6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/94bfeb6d6d4911507bcb5bccd562c0833a9d7ce8)), closes [#332](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/332) [#341](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/341)
* **web:** broad a11y remediation across components (WCAG 2.2 AA) ([102efc2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/102efc24148f0f65349006ef38a7bb27bdddbaba)), closes [#331](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/331) [#343](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/343) [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347) [#330](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/330) [#315](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/315) [#282](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/282) [#321](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/321) [#322](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/322) [#323](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/323) [#326](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/326) [#283](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/283) [#310](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/310) [#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319) [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) [#339](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/339) [#340](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/340) [#313](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/313) [#327](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/327) [#307](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/307) [#308](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/308) [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318) [#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335) [#312](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/312) [#344](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/344) [#345](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/345) [#306](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/306) [#314](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/314) [#317](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/317) [#346](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/346) [#282](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/282) [#283](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/283) [#306](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/306) [#307](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/307) [#308](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/308) [#310](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/310) [#312](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/312) [#313](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/313) [#314](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/314) [#315](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/315) [#317](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/317) [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318) [#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319) [#321](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/321) [#322](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/322) [#323](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/323) [#326](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/326) [#327](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/327) [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) [#330](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/330) [#331](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/331) [#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335) [#339](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/339) [#340](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/340) [#343](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/343) [#344](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/344) [#345](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/345) [#346](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/346) [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347)
* **web:** clear ~45 MINEUR audit findings (batches 5-6/6, [#433](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/433)) ([4325fd1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4325fd1a011358de0d88fdcc28e1d4aeccca57d7))
* **web:** clear ~68 MINEUR audit findings (batches 2-4/6, [#433](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/433)) ([fb00720](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fb007204adb9c2937bdc548b194cd0799fcda33b))
* **web:** clear 24 MINEUR audit findings (batch 1/6, [#433](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/433)) ([cb51902](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cb51902446697f6bdff22cc4561503da531b7407))
* **web:** confirm before a profile switch changes the shell mode (LOCAL-0005) ([9430135](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/94301359f92b66233e8e7c08ea10bae9b0b8a153)), closes [#305](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/305) [#351](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/351)
* **web:** convert remaining {{var}} locale strings to ICU single-brace ([#354](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/354)) ([6a6a1f2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6a6a1f2cbbee26f7fc30d2e86bee74b7036ffd2e))
* **web:** expose RFC 9457 code/traceId on ApiError (AgDR-0079) ([9edd098](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9edd0983ae9f401de3d703b6a335288e1056c6c1)), closes [#256](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/256)
* **web:** favorites server-state via TanStack Query, not Zustand ([#349](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/349)) ([c3d8ce2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3d8ce2276738b734ed3a356c08a9701da2d4f47))
* **web:** graph view — dark theme, clickable nodes, design-system conformance ([fff3f9d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fff3f9dca6b98300a65fe578043adea63ebce731)), closes [#466](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/466) [#471](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/471) [#472](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/472) [#473](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/473)
* **web:** module-agnostic entity:created for the progress metric ([#303](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/303)) ([092f9fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/092f9fba64a012a76156883dc3d9416cc0ccb9b7))
* **web:** password floor, footer links, single main, locale + store hygiene ([75fdfe5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/75fdfe5db46165065018055c39c5f095b155b452)), closes [#311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/311) [#316](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/316) [#337](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/337) [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338) [#342](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/342) [#348](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/348) [#350](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/350)
* **web:** source the sop status enum from enum-values, not a hardcode ([#296](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/296)) ([4b889b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4b889b49c6abc74ee11cf050ea8b49068d563451))


### Features

* **api:** org-owned lab records foundation (AgDR-LOCAL-0038) ([ffb0866](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ffb0866e548eb954652fdd01a7176e778c270924)), closes [#475](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/475)

# [1.63.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.62.0...v1.63.0) (2026-06-11)


### Features

* **api:** add EntityLink + CanvasLayout overlay models (AgDR-0232/LOCAL-0037) ([7a96a0f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a96a0f318121df0a50fedbce8c64e9d84ab9988))
* **api:** entity-link module with both-endpoints BOPLA authz (AgDR-0232/LOCAL-0037) ([fc27445](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fc2744567dca9a143390777ac1e5d2e7d2d1f372))
* **web:** generic graph/canvas collection view with React Flow (AgDR-0232/LOCAL-0037) ([3612094](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/361209475dc91372b9ddb51458b2f0ddb89b38b0))
* **web:** wire graph view into 4 modules + fix latent import cycle (AgDR-LOCAL-0037) ([3c83f43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3c83f437b381bdec7850c804a3d0e1b7c1c4b394))

# [1.62.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.61.0...v1.62.0) (2026-06-10)


### Bug Fixes

* **activity:** record entity-grained reservation audit, prefer it over raw-http ([#177](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/177)) ([1c0fc5a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c0fc5a88babf112ce0008ef612db6fe12f5e7c2))


### Features

* **web:** glassier Tier-4/3 surfaces � vibrancy + specular rim, contrast untouched ([#178](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/178)) ([3d638e9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3d638e9860bb3fd44b63657941f3a50a5d270626))
* **web:** mobile bottom-bar "More" front-door to utility surfaces (AgDR-LOCAL-0036) ([#180](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/180)) ([001007b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/001007bdd8389873f9c7b545f7651781f1af733e))


### Reverts

* **web:** drop mobile bottom-bar utility slot; mobile front-door is Search ([#181](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/181)) ([6439d3d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6439d3d417db314cd86e8f22135d295dc961aa69))

# [1.61.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.60.0...v1.61.0) (2026-06-10)


### Bug Fixes

* **web:** WCAG-derive tier-4 glass opacity + unify menus on glass-popover ([#175](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/175)) ([6305abc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6305abc58aff8b327d982022b39a87b91401dc75))


### Features

* **web:** generic OverlaySeeAll footer for LOCAL-0008 overlays ([#168](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/168)) ([#176](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/176)) ([c331b84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c331b844c17af125c83f36a452123f2d136747e8))

# [1.60.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.59.3...v1.60.0) (2026-06-09)


### Bug Fixes

* **web:** non-product icons + modal glass tier (design-review follow-ups) ([#171](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/171)) ([bdc2101](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bdc210162b36d3523efdbc76e525946cfda51bee))


### Features

* foundations follow-ups from PR [#161](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/161) review ([#163](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/163)-[#166](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/166)) ([#167](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/167)) ([c1ab4da](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c1ab4dadb5b9009b951198d56d9c4d33fbe993a4))
* **web:** utility-area "Utilities" sub-menu front-door ([#168](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/168)) ([#174](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/174)) ([6c2b810](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6c2b8108c37a307a5cc8a186e062a7328fdc87d9))

## [1.59.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.59.2...v1.59.3) (2026-06-09)


### Bug Fixes

* **ci:** cache trivy vuln DB to fix the trivy-fs flake ([#170](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/170)) ([#173](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/173)) ([2cce6b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2cce6b5d6ed39dfa039b294f067f858e55b0cdcb))

## [1.59.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.59.1...v1.59.2) (2026-06-09)


### Bug Fixes

* **modules:** canonical entity slug across overlays + audit (apply AgDR-0231) ([#161](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/161)) ([1a5c331](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a5c331c1983c3f3090342ff8a2142d684f6c0a5))
* **ui:** open the Add-to-signet dialog (Radix asChild trigger lost to TooltipProvider) ([#162](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/162)) ([8c2b1a3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8c2b1a3011091fd5a49a23aec072955264a9a7da))

## [1.59.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.59.0...v1.59.1) (2026-06-09)


### Bug Fixes

* **auth:** surface session-limit 409 fields at body root so the dialog opens ([#160](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/160)) ([d670c8d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d670c8d0b968865f33ebb8ee8cbcde00df79ccd1))
* **messaging:** store chat content as plain text, stop HTML-entity-encoding ([#156](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/156)) ([b83b25b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b83b25b35bddf20f635e529dc9fbc356e8255bbc))

# [1.59.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.58.0...v1.59.0) (2026-06-09)


### Features

* **storage:** backend-neutral FileStoragePort + chat attachments + cross-bucket GDPR erasure ([#159](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/159)) ([e3dc52d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e3dc52dec5b7da8f6dd8bab3f4c1c2a111131a51))

# [1.58.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.57.0...v1.58.0) (2026-06-09)


### Features

* **calendar:** redesign month-nav header — design-system primitives + a11y ([#155](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/155)) ([f0becfe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f0becfe582c0ca02831ced270fa5c774af1fb668))

# [1.57.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.56.2...v1.57.0) (2026-06-09)


### Bug Fixes

* **web:** proxy /socket.io in dev so realtime (chat + calls) connects ([#154](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/154)) ([54b3473](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/54b34732df0189674e39804d28f876b458de2f90))
* **web:** re-enable the glass gate (project-local lint rule) + fix inline-blur drift ([#158](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/158)) ([7216f1b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7216f1b93b47b64a3a890e737ae348ceb317d3ee))


### Features

* **ui:** progressive-disclosure empty state + clickable mode chips for Ctrl+K ([#153](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/153)) ([91c1bc4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/91c1bc4ccaad17d1ace3ef2dbbd0dca9a8496717))

## [1.56.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.56.1...v1.56.2) (2026-06-09)


### Bug Fixes

* **web:** stop persisting authenticated-user PII to localStorage ([#152](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/152)) ([f17520c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f17520cf01104864c40b9e330e84dd7442ab7f03))

## [1.56.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.56.0...v1.56.1) (2026-06-09)


### Bug Fixes

* **calendar:** use the generic SidebarForm pinned-footer pattern ([#148](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/148)) ([97c87e1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97c87e160d7899630a96476164df690a25a3d383))

# [1.56.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.7...v1.56.0) (2026-06-09)


### Bug Fixes

* **ui:** glass tier compliance — opaque dropdowns, stable Ctrl+K frost, popover legibility ([#142](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/142)) ([852e265](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/852e26560f56d6719b5fa0a0dc2f68c562639223))


### Features

* **chat:** enable AI-correction on the message composer ([#144](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/144)) ([531b18a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/531b18a52a25b1ba54274994511f57586b0b1604))
* **chat:** user avatars in the new-conversation picker ([#143](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/143)) ([8f72406](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8f72406f1c77b97f96787c8d5a0e2386ff4329bd)), closes [#141](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/141)

## [1.55.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.6...v1.55.7) (2026-06-09)


### Bug Fixes

* **chat:** render user avatars in chat (members, DM list, messages) ([#141](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/141)) ([33e094d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/33e094d3489c864d9e556a9dc77ee1fdf7a0beac))

## [1.55.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.5...v1.55.6) (2026-06-09)


### Bug Fixes

* **web:** master-detail solid background + honest Call naming ([#140](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/140)) ([ac8ba4c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ac8ba4cf2c447a5f444d16726d9832fb4aa54e4e))

## [1.55.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.4...v1.55.5) (2026-06-08)


### Bug Fixes

* **web:** equipment Kanban/Calendar cards show name not id (B6) ([#139](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/139)) ([401ff6c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/401ff6c36569883c509da066e2200795e7c6025b))

## [1.55.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.3...v1.55.4) (2026-06-08)


### Bug Fixes

* **web:** incoming-call prompt to governed Dialog (audit batch 2) ([#138](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/138)) ([4825b9f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4825b9f24bc6b7eb22a77c7b48463d60d078d12a))

## [1.55.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.2...v1.55.3) (2026-06-08)


### Bug Fixes

* **web:** chat member roster to master-detail inspector slot (audit batch 2) ([#137](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/137)) ([e13eb87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e13eb8788aa76f2db55f61031d3e01093c3bdf78))

## [1.55.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.1...v1.55.2) (2026-06-08)


### Bug Fixes

* **web:** governed Modal surfaces — notes lightbox + settings forms (audit batch 1) ([#135](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/135)) ([9ab797f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ab797fc1401bb00bb98fd47c9d42772b22aa848))

## [1.55.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.55.0...v1.55.1) (2026-06-08)


### Bug Fixes

* **shell:** classic empty-panel (B4) + correct video-call paradigm in docs ([#132](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/132)) ([0135305](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0135305b6b33d4a9ffec453a78f52b58f2debd1f))

# [1.55.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.54.1...v1.55.0) (2026-06-08)


### Features

* **shell:** master-detail layout paradigm + shell-coherence fixes + governance ([#131](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/131)) ([eb3cbe9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eb3cbe99cb62c1047c030dee933c26020543f981))

## [1.54.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.54.0...v1.54.1) (2026-06-08)


### Bug Fixes

* **keda:** pin forgejo-runner ScaledJob to the forgejo-runners namespace ([#128](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/128)) ([6945f96](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6945f96968b4d26fc63ca85a9fe0652786901ebf))

# [1.54.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.53.2...v1.54.0) (2026-06-08)


### Features

* **web:** sweep ad-hoc primitive appearance overrides into variants (AgDR-0227) ([#127](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/127)) ([61c7567](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/61c75672fde1d996c99f1600c24c2f67012eb7d5))

## [1.53.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.53.1...v1.53.2) (2026-06-07)


### Bug Fixes

* **calendar:** hide non-functional recurrence control + drop dead range hook ([#125](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/125)) ([f4355ae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f4355aed1d1276dd2884c6f8f40cf97c7826f952))

## [1.53.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.53.0...v1.53.1) (2026-06-07)


### Bug Fixes

* **ci:** set KEDA rollout.strategy=gradual on the forgejo-runner ScaledJob ([#124](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/124)) ([8e99158](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8e991588d8528d6693e4f314beaf6a4688ec2bb3))

# [1.53.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.52.0...v1.53.0) (2026-06-07)


### Features

* **modules:** AgDR-LOCAL-0021 §5 favorite-label contract ([#12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/12), [#23](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/23)) ([#112](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/112)) ([c819f9e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c819f9e7bddf21815e1584e48e82645f480ed839))

# [1.52.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.51.0...v1.52.0) (2026-06-06)


### Features

* land integrated stack — shell refactor + module-KIND + AgDR-0227 + audit-trail + coverage-manifest (supersedes [#105](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/105), [#117](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/117)) ([#122](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/122)) ([0b1dff7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b1dff751182c444e9ab21a966ae5ed47ad5c528))

# [1.51.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.7...v1.51.0) (2026-06-06)


### Features

* **web:** bound data-table cell height with truncation ([3c41bb5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3c41bb5476e5c166d903bc8796358d6495d36361))

## [1.50.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.6...v1.50.7) (2026-06-06)


### Bug Fixes

* **web:** remove dead LocalStorageKey type export (knip AgDR-0032) ([bb15cb1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb15cb1df15072598350cb13b71fb04e233bf172))
* **web:** remove primary-tinted glow from tooltip surface ([d77e84a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d77e84a57ac2491a5e39db4aa295147a2b1d2397))

## [1.50.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.5...v1.50.6) (2026-06-06)


### Bug Fixes

* **fitness:** regenerate governance index + catalogue + operational surfaces after AgDR-0226 sync ([af5bdfd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af5bdfd0cf24d8bf260e235efd669ccbfd69c2a4)), closes [#120](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/120)

## [1.50.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.4...v1.50.5) (2026-06-06)


### Bug Fixes

* **mail:** return 415 on non-multipart body instead of 500 ([3bce945](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3bce9457f11f5a7790da089aaf131f63d372c9c9)), closes [#104](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/104)
* **shell:** seal the Activity Panel zone — block drag-to-sidebar of its panels ([0bbcb34](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0bbcb34aa17bb3b4aebe833f9cd6d2ce40cef7eb))

## [1.50.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.3...v1.50.4) (2026-06-04)


### Bug Fixes

* **ci:** detect job network in test-api — fixes intermittent testcontainers hang ([#97](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/97)) ([e5583c5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e5583c5d1036006187b8942145cb0a681d1d770e)), closes [#2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/2)

## [1.50.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.2...v1.50.3) (2026-06-04)


### Bug Fixes

* **ci:** step-level gating on deploy jobs — no phantom-red on PRs ([#97](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/97)) ([c361586](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3615867b7988ad6dc8c1ed2953b871e9e5e4d93)), closes [#1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/1) [gitea#23599](https://forgejo.odinlascience.fr/gitea/issues/23599)

## [1.50.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.1...v1.50.2) (2026-06-04)


### Bug Fixes

* **ci:** step-level path gating for test jobs — no phantom-red on skip ([#97](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/97)) ([7f6773d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7f6773d426db7cbdba1838aad05782c0b774f270)), closes [gitea#23599](https://forgejo.odinlascience.fr/gitea/issues/23599)

## [1.50.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.50.0...v1.50.1) (2026-06-04)


### Bug Fixes

* **ci:** bake hadolint/actionlint into runner image + job timeout-minutes ([#97](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/97)) ([67451c6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/67451c65733410f3d7d98697300eadc42f913c86)), closes [#96](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/96) [#3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/3) [#2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/2) [#1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/1) [gitea#27906](https://forgejo.odinlascience.fr/gitea/issues/27906) [gitea#23599](https://forgejo.odinlascience.fr/gitea/issues/23599)
* **ci:** hadolint-clean the ci-runner Dockerfile (DL4006 + DL3008) ([9bf5412](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9bf541273d15ea9c109ba6f115c5e2f45c7c44a6))

# [1.50.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.8...v1.50.0) (2026-06-04)


### Bug Fixes

* **docs:** dictionary entries for STARLIMS/Zotero/Lecturio/UNESS/microplates ([95912f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/95912f64432adc8b6f4c846eae8c2b2750928c8d))


### Features

* **ai:** land AgDR-LOCAL-0029 ask confirm-gate + egress binding ([#95](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/95)) ([9730af1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9730af11a43d96dea41fd98135c98fde534bd5b3))

## [1.49.8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.7...v1.49.8) (2026-06-04)


### Bug Fixes

* **audit:** batch 1 — CRITIQUE + mechanical MAJEUR remediations ([1f201f0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1f201f0604ba78ba875fc086d9acf14507ace19f)), closes [61-#93](https://forgejo.odinlascience.fr/61-/issues/93) [Hi#confidence](https://forgejo.odinlascience.fr/Hi/issues/confidence) [#63](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/63) [#61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/61) [#62](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/62) [#65](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/65) [#73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/73) [#75](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/75) [#77](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/77) [#81](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/81) [#82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/82) [#86](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/86) [#87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/87) [#91](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/91) [#92](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/92)
* **audit:** batch 2 — a11y, input hardening, infra + enum single-source ([51f2800](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/51f280085b9f7f0735af32cab0d2167944cc5165)), closes [61-#93](https://forgejo.odinlascience.fr/61-/issues/93) [#70](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/70) [#72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/72) [#76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/76) [#74](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/74) [#90](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/90)
* **audit:** batch 3 — org DTO contract, docs frontmatter, history guard note ([12a3fef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/12a3fefce493faf9bd076844def6537d877a3f18)), closes [61-#93](https://forgejo.odinlascience.fr/61-/issues/93) [#69](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/69) [#80](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/80) [#83](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/83)
* **audit:** batch 4 — RFC9457 codes, a11y menu, CI pins, deprecation hdrs, docs ([c75783f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c75783f74486c0ff55b8db5060a15c13cdd3cf78)), closes [#68](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/68) [#71](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/71) [#79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/79) [#84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/84) [#78](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/78) [#89](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/89) [#66](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/66) [#88](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/88) [#73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/73)
* **audit:** batch 5 — digest-pin all external container images ([#64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/64)) ([24b3e7c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/24b3e7c275652c3bdf5cadc22664206dba482f52))
* **audit:** batch 6 — genuine MINEUR remediation ([#93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/93)) ([39801ee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/39801eee0bc0355391527fadb86525722d753b18)), closes [#85](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/85)
* **audit:** repoint SOP test SopStatus imports to common/enums ([#77](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/77) follow-up) ([5a44c61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5a44c610905489c9082b0c9135c18a3f51db0229))
* **audit:** resolve 9 deferred mineur findings from batch 6 ([#93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/93)) ([f6dcf21](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f6dcf21456f0ac9f8de3e62f469df6d8206b8709))
* **ci:** custom ci-runner image (node24 + docker-cli + semgrep + zizmor) ([86f3cb1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/86f3cb161ce61d255f9b8dc413fe1d327381b841)), closes [#5b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/5b)
* **ci:** enrich ci-runner image — buildx + compose + cosign + jq ([0afced3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0afced3fed5b59b683fecec8aa368afc63af2984))
* **ci:** eslint ignores .pnpm-store, cspell dict words, actionlint+trufflehog ([024aab1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/024aab17cae070637b28128a2a200ec531634f02))
* **ci:** green the 3 fitness verifiers ([#93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/93) follow-up) ([d1b5e4a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d1b5e4a4804ffe2af27d7b6db1b4af525b2abe8b))
* **ci:** pact provider state role STUDENT -> USER (migration leftover) + zizmor offline ([8deb784](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8deb7841190f85c2f963016b70586408ff8bafb8))
* **ci:** prettier ignores .pnpm-store (pairs with the eslint ignore) ([c3cf1a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3cf1a777f9bddd69952ab0c666a43ca09590fe5))
* **ci:** prettier-format 4 drifted files + actionlint/pipx (synced) ([033ba99](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/033ba996f4cefc73232d1bd48a25ced485615c80))
* **ci:** regenerate docs/llms.txt (stale after doc frontmatter + LOCAL-0028 edits) ([57af775](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/57af775122763c1438a22e4a487557c66a784763))
* **ci:** revert artifact@v4->v3 (Forgejo), .semgrepignore backup sidecar ([3854cf4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3854cf4993968f5d266bf6fa9e1bb1c9609ae067))
* **ci:** security tools as direct binaries + trivy-config flag (synced) ([0d5d580](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d5d580870b254c61c75cfcb910e5c5f8b013bdd))
* **ci:** semgrep error-only + baked semgrep for web jobs + shell-injection ([d75f288](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d75f2887b71349bc20e7c1916010b34b7269359f))
* **ci:** semgrep owasp ruleset, actionlint ignore, artifact@v4 (official docs) ([9cf6d43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9cf6d43bcd2f3e86142c2a7e96c51b55e2c08c63))
* **ci:** trufflehog --results=verified + hadolint v2.14.0 (synced, doc-verified) ([cc6df2e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc6df2ec7ec95bca81f1ea7c66426bb9cab057cf))
* **ci:** unblock pipeline — prisma generate, full-URL actions, fresh contract ([6e02279](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e0227919d4879ce14d25923317e3ae30272bda3))
* **ci:** zizmor gated at high severity (synced — AgDR-0028) ([1ca6f60](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1ca6f6066bb511b7ee2d8aa10aeccf1cdaf3a64f))

## [1.49.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.6...v1.49.7) (2026-06-04)


### Bug Fixes

* **deploy:** disable WAL archiving on staging postgres (33G pg_wal runaway) ([64fb6fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/64fb6faecc7b4e856fa88d0eb6f9dce5da398f35))
* **deploy:** rotate stale tarballs in backup.sh + protect ollama volume ([d1032a3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d1032a39a7b42ed46c4c1f8a9c7fb6a9045b0b5e))
* **paved-road:** harden R38 link gate — browser UA, extraction, OVH allowlist ([af773ed](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af773ed4d362016b5c42187bda2374bd56580c46)), closes [112/#113](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/113)

## [1.49.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.5...v1.49.6) (2026-06-04)


### Bug Fixes

* **paved-road:** clean up R38 link-rot — dead links + false-positive skips ([c0005aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c0005aab2ba061dc8b0d24ead7c0f4cb47a7a6d8))

## [1.49.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.4...v1.49.5) (2026-06-04)


### Bug Fixes

* **i18n:** convert all remaining _one/_other plural keys to ICU syntax ([f698c51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f698c51a48fca6a525e0b9cb594086182afa576a))
* **web:** mark the module tools panel as a portal so it renders ([#51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/51)) ([af998a8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af998a82937786a8227b4dbb6c57002c49732a06))

## [1.49.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.3...v1.49.4) (2026-06-03)


### Bug Fixes

* **i18n:** translate the panel loading fallback (refs [#51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/51)) ([cf83da5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cf83da514559b8219d5d84377853601a35198ec0))
* **i18n:** use ICU plural syntax for hub module counts + progress streak ([0a48cfe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0a48cfec17203981c6812310541ae14029458d56)), closes [#50](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/50) [#52](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/52)
* **ui:** put overlay z-index on the Base UI Positioner, not the static Popup ([1fc8fa7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1fc8fa73388ac63266d511df72089360700bb2c0)), closes [#49](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/49)
* **web:** unwrap paginated sessions envelope so /profile renders ([668a8d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/668a8d17761d2f969ff680fd9c0723aff4eed78c)), closes [#48](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/48)

## [1.49.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.2...v1.49.3) (2026-06-03)


### Bug Fixes

* **paved-road:** exclude managed agent surface from consumer formatters (read-only) ([3ab50fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ab50fe930b7e4382f20865078764468cf784c72))

## [1.49.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.1...v1.49.2) (2026-06-03)


### Bug Fixes

* **agdr:** green LOCAL conformance gate (LOCAL-0027 blocks, LOCAL-0028 baseline) ([40d2029](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/40d20293f684bcfeb2610604d901c308d3e6ea44))

## [1.49.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.49.0...v1.49.1) (2026-06-03)


### Bug Fixes

* **api,web:** resolve browser-test findings [#39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/39)/[#40](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/40)/[#41](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/41) ([9dca730](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9dca730b5e4feced9f5f8ce55933502018270bd3))

# [1.49.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.48.3...v1.49.0) (2026-06-03)


### Features

* **browser-test:** add visual & interaction-correctness dimension to E2E skill ([79d3652](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/79d3652de6049cd69c5e4cce29f04697228bfd34))

## [1.48.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.48.2...v1.48.3) (2026-06-03)


### Bug Fixes

* **deploy:** align dev-env, API Dockerfile + ports with paved-road + official docs ([88cbae1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/88cbae1e1942b073bf9ec85884ecb81c15ba0ee4))

## [1.48.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.48.1...v1.48.2) (2026-06-03)


### Bug Fixes

* **api:** resolve /api-test findings — collections 500, notes PATCH 404, preferences guard ([febe8db](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/febe8db493c2900dab4315c96e21f5831ee4879e)), closes [#16](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/16) [#17](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/17) [#35](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/35) [#16](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/16) [#17](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/17)

## [1.48.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.48.0...v1.48.1) (2026-06-03)


### Bug Fixes

* **web:** keep mascot scissor + frustum sane through entry & hover ([df6125a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df6125ae6af99bd18e335e22c48ffcc7f0917dfe))


### Performance Improvements

* **web:** decimate landing mascots (-95% tris, -91% transfer) ([c263709](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c263709f2941072203d01705b2f5941c90e72c1d))

# [1.48.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.47.4...v1.48.0) (2026-06-03)


### Features

* **web:** left-align landing text per AgDR-0220 ([1dd92ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1dd92efa6921dab8ba30273f3f4dfe6e8742ec77))

## [1.47.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.47.3...v1.47.4) (2026-06-02)


### Bug Fixes

* **web:** ask-mode shows its own error, not the correction message ([112e3c0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/112e3c0344d42efe097d66fe6b27511fd7a10a82))

## [1.47.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.47.2...v1.47.3) (2026-06-02)


### Bug Fixes

* **web:** ask-mode hint reads '? demander' / '? ask', not the opaque 'IA/AI' ([994f564](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/994f5649bd859f35044fbc00eaa33c00b94b4389))

## [1.47.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.47.1...v1.47.2) (2026-06-02)


### Bug Fixes

* **web:** de-duplicate ask-mode row + add the ? hint to the palette tips ([ff55124](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ff5512481781641f3df9b77958bef51d093a42b3))

## [1.47.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.47.0...v1.47.1) (2026-06-02)


### Bug Fixes

* **ai:** give self-hosted LLM calls a 45s single-shot timeout + keep model warm ([d2d30b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d2d30b1bf19753db1485331074266d91c8d68110))

# [1.47.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.46.0...v1.47.0) (2026-06-02)


### Bug Fixes

* **web:** derive panel zone from kind in use-module-shell (AgDR-LOCAL-0026) ([046977e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/046977ef27b660ef6c8ed87a2ff0e0eddc5eaeb8))


### Features

* **web:** ask mode in command palette wired to /ai/resolve (AgDR-0217) ([2855d0d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2855d0defa73297324dc862458aaa309e6d46c40))

# [1.46.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.45.1...v1.46.0) (2026-06-02)


### Features

* **ai:** /ai/resolve endpoint for Cmd+K ask resolution (AgDR-0217) ([449322d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/449322d6b2724490d543fb798ec851676522c9c3))

## [1.45.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.45.0...v1.45.1) (2026-06-02)


### Bug Fixes

* **ai:** switch self-host corrector to mistral-nemo (12B) + over-gen guard ([bbb15c6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bbb15c6592fc592eee3d829e5f42119b598024c0))

# [1.45.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.44.2...v1.45.0) (2026-06-02)


### Features

* **ai:** self-hosted Mistral as default text corrector (AgDR-0206) ([daec732](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/daec7321f72966c386867aa0c6489cf05f1968ca))
* **deploy:** self-hosted Ollama + Mistral upstream behind LiteLLM ([5acdd81](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5acdd819b4003cfe715d6bbe661af3af57d570cb))

## [1.44.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.44.1...v1.44.2) (2026-06-02)


### Bug Fixes

* **web/landing:** keep mobile snap sections within one viewport ([63bc810](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/63bc8107e682f2716b843ebbdfe86c486cf7efce))


### Performance Improvements

* **web/landing:** promote static blur glows to their own GPU layer ([b1284b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b1284b5a37fc8172d6f9704a8cc989881fc69cff))
* **web/landing:** render mascots through one shared WebGL context ([c4adcc2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c4adcc24ff6073c073b4f432a1d0b23ddccf2af1))
* **web/landing:** suspend backdrop-filter during snap transitions ([ea84c8e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ea84c8e1969d726335bc5e25944fa60e1516a9d1))

## [1.44.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.44.0...v1.44.1) (2026-06-01)


### Bug Fixes

* **web:** view switcher belongs with the data, not the Module Action Band (AgDR-LOCAL-0025) ([4bfcd60](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4bfcd60bf0cc92a5bba8a56182a6888c11473a1e))

# [1.44.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.43.0...v1.44.0) (2026-06-01)


### Bug Fixes

* **activity-bar:** object-safe label fallback (namespace-id render crash) ([044516c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/044516c83ff670ac1af6534d34ce0b414ef309e3))
* **i18n:** viewComparison ICU plural — i18next-icu ignores _one/_other suffixes ([3c52dc2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3c52dc21c7e3fbbea73806d83260345d473ad42e))
* **web:** action derivation falls back to legacy placement for un-migrated actions ([3550d79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3550d79abd1da2157f30641268a9ffa963edff8b))
* **web:** derive Compare visibility from real capability, not blanket default ([7604b6e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7604b6e317b08d1b43f86cc07ad67b87c4d884f7))
* **web:** make selection checkbox tappable on touch (AgDR-LOCAL-0025) ([418ffd4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/418ffd4096e27001a8c15f575a1d30393e217d49))
* **web:** selectAll/clearSelection track selection mode (AgDR-LOCAL-0025 implicit model) ([f683e91](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f683e91bdb29075e70fed34c8fdb459cf8db2db5))


### Features

* **web:** action-surface descriptor + derivation function (AgDR-LOCAL-0025) ([c25805e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c25805ea2fdbf822758b5018667b251000309b63))
* **web:** categorize remaining module actions (AgDR-LOCAL-0025 descriptor) ([6e991c8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e991c812f324b3ef66cac16fff29ab914363827))
* **web:** checkbox-as-entry for card selection (AgDR-LOCAL-0025) ([6d5c0f1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6d5c0f1e9db41e03f9786280b4e584e97bb589a1))
* **web:** checkbox-as-entry for table selection (AgDR-LOCAL-0025) ([362d7d0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/362d7d08984733a17364a41683c73f1cf4d9a771))
* **web:** compact icon-only view toggle (AgDR-LOCAL-0025 representation control) ([6c2f5ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6c2f5efb70047d3f870d991e6a0a20fce8878582))
* **web:** contextual selection bar from declarative context:selection actions (AgDR-LOCAL-0025) ([e6d2303](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6d23031b6a916e3f4d3637813a641dfab876916))
* **web:** default Primary Side Bar left, Secondary right (AgDR-LOCAL-0026) ([ffc0b30](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ffc0b30cc1c3fc968c6609189f8382b59d2e8d01))
* **web:** derive Module Action Band surfaces from descriptor, not placement (AgDR-LOCAL-0025) ([44d5bd4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/44d5bd40cb158c30120c84fbe39279e29869056d))
* **web:** derive panel zone from kind, not hardcoded zone (AgDR-LOCAL-0026 item 8) ([a3cca42](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a3cca42b3710212e88b9f4f5143ffcdf27af6082))
* **web:** hybrid view switcher — segmented for 2 views, trigger+menu for 3+ ([2c61386](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2c6138604e0d915a55b086e3e3496bdd26d804e0))
* **web:** mobile create FAB via ModuleAction.category (AgDR-LOCAL-0025) ([9e9e1f2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9e9e1f2f837e774d391cdac6e1a6b0b77bd817a5))
* **web:** page-level select-all checkbox in table header ([abae787](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abae7878f2bd3a123defb45ba102e42b01120ceb))
* **web:** relocate view switcher into the Module Action Band representation slot (AgDR-LOCAL-0025) ([bfc0b9e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bfc0b9e0f259e8c66b40c04899db8daabf396795))
* **web:** remove per-module menu from IDE Title Bar (AgDR-LOCAL-0025) ([81b76ee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81b76ee0696085bd6345dd14b459108a2ae4e069))
* **web:** selection-bar sticky + always-visible table checkboxes (AgDR-LOCAL-0025) ([7febfb6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7febfb6e9dcce9b44d293479aa4687960948232e))
* **web:** show Module Action Band overflow in IDE too (AgDR-LOCAL-0025) ([c993191](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c993191ad1878fc33faf8597b15aea77597ae807))
* **web:** unbounded selection; compare limit enforced at action time (AgDR-LOCAL-0025) ([f2d887d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f2d887d00ddc40d802b9c11cd15ee20fcc209e10))
* **web:** view switcher as a single compact trigger + menu (AgDR-LOCAL-0025) ([72d8144](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/72d8144773ac7b89d238f417e6ade7648725fedb))

# [1.43.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.42.1...v1.43.0) (2026-05-31)


### Bug Fixes

* **auth:** cookie maxAge is milliseconds, not seconds ([ad2f755](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ad2f755b8a4cb1cbfecf7fe7c57c1f24551e4ee8))
* **db:** wire dead lint-migrations gate + strip-comment fix + skip historical ([61698fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/61698fd041b2be908d3a5a56d5b90e139439609e))
* **deploy:** align cache engine to Valkey per AgDR-0091 (was redis:8-alpine) ([963e371](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/963e37162a702f9a7c87855b50a09df9dd7c7b03))
* **deploy:** host backup dumps ALL databases (was ols+glitchtip+sonarqube only) ([9b35404](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9b354040c89daea437512ed01c6ff621a1aab2fa))
* **deploy:** pin rolling image tags to digests (AgDR-0134, divergence D3) ([bc83d4e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bc83d4e3af09d698833a6694d37bb6a6e93ff347))
* **deploy:** run prisma migrate deploy in deploy-staging + deploy-prod ([b8b56f7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b8b56f72d9bf0e009542d5e9d0c21b761e12593d))
* **deploy:** self-healing multi-DB postgres init + all-database logical backup ([0b2eb48](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b2eb482252a8b387dda914477e09ebbda56d64a))
* **editor:** use workspace TypeScript via .vscode/settings.json ([5d30e65](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d30e65db0a28439415f64e4c92170893c79750b))
* **modules:** break view-registry import cycle + refresh dep-cruiser baseline ([0bf4b41](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0bf4b41c81a2aae51a53fd1a70159727c7feb330))
* **monitoring:** remove dead minio prometheus scrape target (SeaweedFS, AgDR-0090) ([d592dfb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d592dfbbd4701eba0a6bd2ba5981d0226cc6ef36))
* **ntfy:** all CC hooks to shell form + ASCII Stop body (AgDR-0170) ([8c3233c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8c3233c31bf7db1427879a2a26d7c534de129d03))
* **ntfy:** ntfy-post.sh self-sources .claude/ntfy.env so Stop/Notification hooks fire (AgDR-0170) ([97a6561](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97a6561c7d8c089c1618547a10033261dc877314))
* **ntfy:** portable hook paths via $CLAUDE_PROJECT_DIR (AgDR-0170) ([bf16395](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf1639511d0c6670401bfc07fd12553905bcb166))
* **ntfy:** wire Stop + SessionStart env-bootstrap hooks so notifications fire (AgDR-0170) ([3db6fe4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3db6fe4d49f4ec8a268de6c015a2aa166c54ee81))
* **observability:** trace Prisma query spans via @prisma/instrumentation (AgDR-0129) ([b9a8e90](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b9a8e90a6cb2a828ab7b52a5d9346ad518f3acb0))
* **sweep:** tokens via env, not inlined in committed skill (AgDR-0105/0013) ([b77d337](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b77d3378aa2590b9feafa03505a4d6e72eb3bad8))
* **web:** wire size-limit bundle budget + CI gate (AgDR-0030) ([81b2cd3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81b2cd3e1c33ca82f5d57a34be75852efe61c56b))


### Features

* **agdr:** governance index — governs: on module-system LOCAL AgDRs + generated index ([869a4dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/869a4dcfdbf52ede9a9eb7e14c64b47a341f02c2))
* **auth:** rework UserRole to access-control + tier-based module access (AgDR-LOCAL-0001/0007) ([f41b2d4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f41b2d45bc1c8a0c792af28017f92fb8f83448cb))
* **ci:** cosign SLSA build provenance for the api image (AgDR-0134, Forgejo-compatible) ([172e37e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/172e37e4737a23dd91c06a94ae93bde512c54fd5))
* **db:** add ORCID UserAffiliation + Organization tier/discount (AgDR-LOCAL-0001/0007) ([0bb6686](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0bb6686046648bb45fad41c68b6910522bc8217d))
* **deploy:** add fully-isolated staging compose overlay (AgDR-0109) ([2a2f5c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2a2f5c4093a0d968f17ea05771e2807607fd629c))
* **deploy:** add SeaweedFS object-storage stack (AgDR-0090, supersedes archived MinIO) ([a5408c8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5408c85d722c6701c6ebcde8557df482edd23a8))
* **deploy:** adopt Loki + Tempo — align prod observability with paved-road (AgDR-0125/0127) ([4063137](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4063137c0ebbb8d9f08594114f3f47aae6f88e4d))
* **deploy:** bump ols-postgres base to PostgreSQL 17 (AgDR-0083, divergence D5) ([68dbc0c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/68dbc0c81801d42e4d50fe27c650ed398e54e7a5))
* **deploy:** cut over object storage to SeaweedFS (AgDR-0090 D1) ([a023c2c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a023c2cf1c5f176991a4030995d9e5edcafb12ff))
* **deploy:** decommission MinIO — SeaweedFS migration complete (AgDR-0090 D1) ([5814fc9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5814fc9e7b2b414fe6a6c438a0d2f1ae835123f7))
* **deploy:** litellm uses the shared postgres (AgDR-0083 one-Postgres, divergence D4) ([27e1cd2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/27e1cd21b271e767da86ef61932bb5c93f49ec14))
* **deploy:** split deploy pipeline into staging auto + prod manual gate (AgDR-0109) ([e93633f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e93633ff365f1ecc777009150cc386c05514ad3b)), closes [#7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7)
* **deploy:** true image promotion + web image signing (AgDR-0109/0134) ([b0eb530](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b0eb530f7b75e17bcec2295b0f90691b2fb0bf5c))
* **docs:** apply Vale prose/terminology linter (AgDR-0211) ([f790798](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7907983d4338c876ccc4dac31eb0e6b6a00ce04))
* **email:** queue transactional email via BullMQ (AgDR-0094) ([b88605b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b88605b6572e29d22b6a8fd61135ac79191679b0))
* **fitness:** adopt the consumer verification catalogue (paved + LOCAL) + wire into fitness:check ([163e3bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/163e3bd0a428b854d7ca0dd15c5ee69308e80596))
* **fitness:** check-deployed-image --live (Layer 3 — compare AgDR engine vs running VPS images) ([bb7ba3f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb7ba3f711b896707d9ec791fecab5d94e4bd853))
* **fitness:** check-deployed-image reads Dockerfile FROM bases + AgDR-0083 postgres ([027a5e0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/027a5e0444fc642f722fa2976e5ba1fd955732d0))
* **fitness:** close config-validity gaps — compose config + Caddyfile validate ([27a82b6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/27a82b6afb4f04e525061907a27e2f4b3038232d))
* **fitness:** deployment-conformance check (AgDR-0156 §4) + wire into run-all ([7b112c1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7b112c1f510997780511ab12995270c6adcb2a05))
* **fitness:** enforce jscpd as a copy-paste gate (AgDR-0029) — brownfield 6% ratchet ([e4f5014](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e4f5014eb8c57ee37f7f86905e7015350ebff00e))
* **fitness:** enforce knip dead-code gate + remove dead dep (AgDR-0032) ([80ffd62](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/80ffd621965999070882accc5c82fbd6893ed957))
* **fitness:** implement missing fitness:check gate (AgDR-0156) ([7145bf1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7145bf19991bf34cb56c2b1b07071a6e698dda74))
* **fitness:** markdown cross-file consistency verifier — lychee + codegen markers (AgDR-0200) ([eefcbb2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eefcbb2eaa5ffc7b36a5d3c36ee47de9251b54e2))
* **fitness:** supply-chain image-pinning verifier — catches live :latest drift (AgDR-0134) ([49f5696](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/49f5696b03b89f52d2f846b7ecbbf83440865fbf))
* **fitness:** wire governance-index freshness into run-all + AGENTS.md pointer ([0951836](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/095183644df688a5b835a282d7fd8d007118cf0e))
* **governance:** forward AgDR->docs traceability in the index (RTM bidirectional) ([b2e8629](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b2e8629e5eee6251b521e9f91e269e0a471cc8ab))
* **modules:** 4 generic views + multi-view toggle (LOCAL-0021 — all 6 views) ([9392f1e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9392f1ea0a30cd5d0ae0118c5399dd6176eec1f2))
* **modules:** collection capability foundation on ModuleDefinition (LOCAL-0021 step 1) ([986dd64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/986dd643625126d524dd150a68d0d785042ac772))
* **modules:** collection pilot — contacts declares the capability (LOCAL-0021 step 2) ([7fa786a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7fa786ac1b7fb292b7049a675b335006128c0b93))
* **modules:** declare collection capability across all data modules (LOCAL-0021 §3) ([b72a155](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b72a1552f0db08952ca3a2edb93b79f8685e137b))
* **modules:** drag-and-drop Kanban mutation via declared handler (LOCAL-0021) ([e1d12aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1d12aa8965593c9d3a78fc4339b668c2023c323))
* **modules:** migrate projects + reservation to generic views, delete bespoke (LOCAL-0021) ([d56adbe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d56adbe7c769d90d42a20ea403d32bae76bd8515))
* **modules:** open the view registry for module-specific custom views (AgDR-0207 sec.7) ([560b6e1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/560b6e13228387bac47ba0db481c9a93c21b95c7))
* **modules:** view registry + CollectionView dispatcher (LOCAL-0021 step 2) ([495c6ba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/495c6bab3aa9702e66aaefb53298d01b34703d21))
* **session:** headless just-work sessions run in auto permission mode (AgDR-0169/0171) ([004bec0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/004bec01cd63d81190e887d79fcaf0efa6b93372))
* **web:** add System (auto-follow-OS) theme mode (AgDR-0038) ([e6e340f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6e340fd93b2a24609e56a89c592d83a4bf19c88))
* **web:** data-table on TanStack Table engine (AgDR-0209 follow-through) ([a6f54e8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a6f54e8a3b976db710d2d58999d9fda7b1e86835))

## [1.42.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.42.0...v1.42.1) (2026-05-28)


### Bug Fixes

* **api:** test-postgres helper works around kube-router FORWARD DROP ([4b6f8b3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4b6f8b31617d50fb03d4733bd4ce579c2443c4ab))

# [1.42.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.41.0...v1.42.0) (2026-05-28)


### Bug Fixes

* **skills:** /pentest discovery + .claude/ mirrors ([e243f9e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e243f9e92620b385d6b4743b3abdce84a11b11b9))
* **skills:** restore OLS substitutions in /pentest skill bundle ([de093b8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/de093b8a8e353ac96b64fe7d01c5c4ec067d6375))


### Features

* **skills:** mirror /pentest skill bundle from sensa-paved-road ([755721f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/755721f5ef1ecb9933c3d0bac82eca7678abe4ed))

# [1.41.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.40.0...v1.41.0) (2026-05-28)


### Bug Fixes

* **just:** handle 4 worktree states in work recipe (resume after stop) ([81c39a2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81c39a216b34c2e92d95ef87b7c9a4bf9e24bb7b))


### Features

* **just:** add [r N] remove action to sessions picker ([d9e8e2a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d9e8e2a541da751ccac001d39adefe8087ddd80f))

# [1.40.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.39.0...v1.40.0) (2026-05-28)


### Features

* **.claude/settings.json:** mirror opencode.json permission to CC (Layer 3c) ([e624f27](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e624f27ea22f4957cbef121a0ba5ab5351b24f20))

# [1.39.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.38.1...v1.39.0) (2026-05-28)


### Bug Fixes

* **just:** reset-failed after work-stop/remove to clear picker ghosts ([3061243](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/306124370ee0ade051362d9bdbd38ddcd325ca4d))


### Features

* **.claude:** mirror slash commands + skills from .opencode/ for CC parity ([790aea7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/790aea742116f478d99728957def89fd7c9e4e98))

## [1.38.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.38.0...v1.38.1) (2026-05-28)


### Bug Fixes

* **just:** wrap SSH-dispatch in bash -lc for mise shims in PATH ([af01556](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af015560ae171d34ce556c42f495aa8ee04693d2))

# [1.38.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.37.0...v1.38.0) (2026-05-27)


### Features

* **api:** erase personal owned content on GDPR account erasure (AgDR-0133) ([17714c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17714c2e3b1ab3bbaceb7355b1dc8a9685a73d33))

# [1.37.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.36.0...v1.37.0) (2026-05-27)


### Features

* **api:** adopt @nestjs/versioning URI v1 mechanism (AgDR-0077) ([a7a08a4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7a08a4515e442822069b196eb099fb70575caf1))

# [1.36.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.35.0...v1.36.0) (2026-05-27)


### Features

* **dev:** add devcontainer + mise reproducible dev environment (AgDR-0150) ([79fc9fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/79fc9fa20e9624274039a37302b4569a0d219448))

# [1.35.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.34.0...v1.35.0) (2026-05-27)


### Features

* **ci:** run quality tasks via turbo run + self-hosted remote cache (AgDR-0022) ([cc84cf6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc84cf66903109b7b8132dd91d54d09e8140db5f))

# [1.34.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.33.1...v1.34.0) (2026-05-27)


### Features

* **deploy:** self-hosted turborepo remote cache server (ducktors, AgDR-0022) ([cbeb4d0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cbeb4d0ca35855f59d9641c6a5ee58bcd39074fc))

## [1.33.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.33.0...v1.33.1) (2026-05-27)


### Bug Fixes

* **ci:** mirror hadolint+actionlint to a forgejo package so config-lint goes green (AgDR-0028) ([807fa0b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/807fa0be016de2345bcef06ee1e1d4589db28279))

# [1.33.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.32.0...v1.33.0) (2026-05-27)


### Features

* **web:** wire @storybook/addon-vitest component VRT in browser mode (AgDR-0117) ([d390613](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d390613a56fcfe8cf860f6c2d6a59a2cdfd96ba0))

# [1.32.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.31.0...v1.32.0) (2026-05-27)


### Features

* **ci:** add Pact can-i-deploy gate + record-deployment to deploy workflows (AgDR-0119) ([d6c11f9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d6c11f9d18e3e968709f47588ae10419a443144b))

# [1.31.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.7...v1.31.0) (2026-05-27)


### Features

* **ci:** provider verify-from-broker + publish verification results (AgDR-0119) ([d034a82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d034a8252aab6a3057e1de9bc1eeb85c44e3e26d))

## [1.30.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.6...v1.30.7) (2026-05-27)


### Bug Fixes

* **test:** add missing 60s afterAll timeout to password-reset spec (testcontainer stop flake) ([d36deb7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d36deb7591990034614734c85d873216065d7c87))

## [1.30.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.5...v1.30.6) (2026-05-27)


### Bug Fixes

* **ci:** revert config-lint to github-download (docker blocked by act isolation) ([4ffdf54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4ffdf54033883f9d307d04802de115de5514e64f))

## [1.30.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.4...v1.30.5) (2026-05-27)


### Bug Fixes

* **ci:** mirror prod Zod pipe + body parser in the provider pact test (AgDR-0119) ([73745d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/73745d6dd59357b0621a777e0621ecc48e3823d4))

## [1.30.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.3...v1.30.4) (2026-05-27)


### Bug Fixes

* **ci:** run config-lint linters via docker images + pip, not github-release binaries (AgDR-0028) ([7fcbde6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7fcbde6b4538b4f4fc4137834e18fddf4012232b)), closes [Hi#severity](https://forgejo.odinlascience.fr/Hi/issues/severity)
* **ci:** stub CacheService in the provider pact test so it boots without Redis (AgDR-0119) ([c0b7a98](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c0b7a98a02b4fa368702153aa689a383e4e144b8))

## [1.30.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.2...v1.30.3) (2026-05-27)


### Bug Fixes

* **ci:** drop invalid --db-repository from trivy config (AgDR-0140) ([4533002](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4533002e7cf023135469ef57855d31b9d7e4af78))
* **web:** update contacts e2e mocks to the {data,meta} envelope (AgDR-0076) ([048b205](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/048b2059d59a1e06d56be9727cfcd4baa462e6da))

## [1.30.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.1...v1.30.2) (2026-05-27)


### Bug Fixes

* **ci:** land consumer pacts in the broker + stabilize provider verification (AgDR-0119) ([8ef990b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8ef990bdbc05f58786d873a73681ea7429804866))

## [1.30.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.30.0...v1.30.1) (2026-05-27)


### Bug Fixes

* **ci:** harden security scanners against concurrent-push rate-limiting (AgDR-0140) ([beadf9f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/beadf9fbf187d5334846d462c73ecf62bfd8ebf4))

# [1.30.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.29.0...v1.30.0) (2026-05-27)


### Bug Fixes

* **ci:** override tmp>=0.2.6 to clear the HIGH path-traversal that red-gates pnpm audit ([f49c861](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f49c86163e6c38322b1e749484daac8e9e891b16))
* **ci:** run api-security Semgrep in a venv, not the node-less container (AgDR-0028) ([41bdb65](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/41bdb6521b338eac8411852f580450914454aa43))
* **ci:** supply dummy env to contract-freshness so openapi:generate boots (AgDR-0065) ([bd5cf05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd5cf05e7ca3deb18a4b51692bd7a011d46ec709))


### Features

* **web:** add theme-color meta for first-paint browser UI (AgDR-0038) ([7a44f1c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a44f1c3b0aa314cd4b5ccee6d8ce93b51fed46d)), closes [#fffbff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/fffbff) [#353438](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/353438)

# [1.29.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.28.1...v1.29.0) (2026-05-27)


### Features

* **ci:** publish consumer pacts to the self-hosted Pact Broker (AgDR-0119) ([96a3db3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96a3db3cc6a09f26d705a5482fef2916afeede09))

## [1.28.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.28.0...v1.28.1) (2026-05-27)


### Bug Fixes

* **api:** anonymize event_log actor on user erasure (AgDR-0133/0149) ([3798dab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3798dab68411f8f94348486f7f482875af760923))

# [1.28.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.27.1...v1.28.0) (2026-05-27)


### Features

* **api:** add Unleash kill-switch on the ai text-correction endpoint (AgDR-0148) ([12f9ab4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/12f9ab411276c518d5981dd5a5a498c91ad6861b))

## [1.27.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.27.0...v1.27.1) (2026-05-27)


### Bug Fixes

* **legal:** correct cookie disclosure to match httpOnly auth cookies (AgDR-0198) ([b3d2ff5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b3d2ff5b3c8a06f11af131a016116651a51aedec))

# [1.27.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.26.0...v1.27.0) (2026-05-27)


### Features

* **api:** add backend feature-flag service over unleash-client (AgDR-0148) ([d3bd417](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d3bd417d8a408c1570b6de61b8599c007d9afa9e))

# [1.26.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.25.0...v1.26.0) (2026-05-27)


### Features

* **api:** add analytics domain-event outbox writing to event_log (AgDR-0149) ([46483bc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/46483bc48e5bdad558722587452cd9a6112e0e5b))

# [1.25.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.24.0...v1.25.0) (2026-05-27)


### Bug Fixes

* **deploy:** pact-broker healthcheck must hit 127.0.0.1, not localhost (AgDR-0119) ([f4d8093](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f4d809340b52f03823fb95a914cd78b8c1ccd390))


### Features

* **docs:** add Astro Starlight external product docs site + serving stack (AgDR-0145) ([3ac4091](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ac4091e9cd7c393f4ebaa75c9a5b50988c6f124))

# [1.24.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.23.0...v1.24.0) (2026-05-27)


### Features

* **deploy:** add Metabase product-analytics stack on ols_app_net (AgDR-0149) ([f5b18d8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f5b18d8636f55a9be43200e9973dfafa9dd20d1e))

# [1.23.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.22.0...v1.23.0) (2026-05-27)


### Features

* **deploy:** deploy self-hosted Unleash feature-flag server (AgDR-0148) ([ce2c30e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce2c30ed10ab776a141d1b69582cfd9cc099b9fb))

# [1.22.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.21.0...v1.22.0) (2026-05-27)


### Features

* **deploy:** deploy self-hosted Pact broker (AgDR-0119) ([0088670](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0088670a5c21a223673cd53e00ee03ea34b8fb07))

# [1.21.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.20.0...v1.21.0) (2026-05-27)


### Features

* **api:** set Cache-Control no-store on GET responses (AgDR-0076) ([c872155](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c87215599cc44c9a8a3385bfaa3610c3855aade2))

# [1.20.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.19.0...v1.20.0) (2026-05-27)


### Features

* **sre:** add API availability SLO burn-rate alerts + error-budget policy (AgDR-0130) ([8fb2f5d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8fb2f5d6921b727d7447119b0642984c8fb9a996))

# [1.19.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.18.2...v1.19.0) (2026-05-27)


### Features

* **api:** export http_request_duration_seconds for SLO measurement (AgDR-0130) ([433ace8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/433ace80c39aa0301324b048c2078224e5784879))

## [1.18.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.18.1...v1.18.2) (2026-05-27)


### Bug Fixes

* **api:** bump multer 1.4.5-lts.x -> 2.1.1 to clear 7 HIGH CVEs (AgDR-0140) ([feacfa4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/feacfa4896b177acde24c8f49f76627ba2bf2f0f))

## [1.18.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.18.0...v1.18.1) (2026-05-27)


### Bug Fixes

* **docs:** cspell lint-staged tolerates all-ignored staged sets (AgDR-0033) ([634a5b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/634a5b505cb3a28c8a4eaf2388fc286994b0ff6d))

# [1.18.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.17.0...v1.18.0) (2026-05-26)


### Features

* **web:** adopt Storybook v10 as the UI component catalog (AgDR-0116) ([5d493a8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d493a8d72e7c840a6b014defc20390633962b7f))

# [1.17.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.16.0...v1.17.0) (2026-05-26)


### Features

* **api:** dedup side-effecting POSTs via Idempotency-Key header (AgDR-0078) ([d920024](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d920024dae3803a24cb5820f0f2fdde2e9a49235))

# [1.16.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.5...v1.16.0) (2026-05-26)


### Bug Fixes

* **api:** load OVH Secret Manager secrets before env validation (AgDR-0069) ([08b1c3d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/08b1c3d9331c81826ec5f1ff77d6dbf6a2d561aa))
* **api:** rebuild .env.example from the real env contract + adopt api-test fix ([011e281](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/011e2812f793c12e01052eca87a7bf0af745e0c2))
* **deploy:** correct placeholder domain ols.fr to odinlascience.fr ([8d20888](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8d20888bb4b2dd346397234d4f282326932151ff))
* unify mail/product domain on odinlascience.fr (drop .com) ([c49160b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c49160b2d7e60ea2792b59109d2719378dc62376))


### Features

* **web:** client-side undo/redo command log (AgDR-0197 P1) ([5a9c506](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5a9c506d2c87b6246973be734e9ffc71d27ce6c3))
* **web:** land undo/redo command log + remove history backend (AgDR-0197) ([02a24fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/02a24fe1e4ee91581e3b905220565841c026c494))
* **web:** wire axe-core/playwright e2e a11y gate + label icon buttons (AgDR-0118) ([3027b4e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3027b4ebc223be004dd8ab6c8a8db94338960534))

## [1.15.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.4...v1.15.5) (2026-05-26)


### Bug Fixes

* **ci:** cap KEDA runner maxReplicaCount 10->4 to stop CPU oversubscription ([5be7631](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5be76311af1957308aafeff62037820241aded06)), closes [#698](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/698)

## [1.15.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.3...v1.15.4) (2026-05-26)


### Bug Fixes

* **web:** build image from repo-root context (pnpm workspace lockfile) ([fafdd43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fafdd43f93c7a31d477e3bda9bfea558d6227474))

## [1.15.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.2...v1.15.3) (2026-05-26)


### Bug Fixes

* **api:** document GET /sessions response body (@ApiOkResponse) — AgDR-0075 ([bbf5cd6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bbf5cd68d41047cb70823684700b59f474534009))

## [1.15.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.1...v1.15.2) (2026-05-26)


### Bug Fixes

* **web:** stop Sparkles crashing the auth-page test shards ([5931cac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5931cac12c0c4bfd7565c20da3d2fb1d76686e8f))

## [1.15.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.15.0...v1.15.1) (2026-05-26)


### Bug Fixes

* **web:** clear fetch timeout timer on settle (AgDR-0052 follow-up) ([9986981](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9986981aa476147f92b12ce728adcd2ca3f8f96c))

# [1.15.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.14.4...v1.15.0) (2026-05-26)


### Bug Fixes

* **api:** make testcontainers prisma-migrate spawn cross-platform (Windows) ([dd54bf4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd54bf496033e4433c7a5b3ae30aa55fbca6f454))
* **api:** redact set-cookie/token/secret/user.email from logs (AgDR-0128/0133) ([54e44c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/54e44c40d6c10749de524505d52fec7bfc487df4))
* **ci:** prevent shell injection via PR title in validate-pr-title ([9d1b034](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d1b034c8534980b2d347d05d2cd58aa75eb867e))
* **repo:** make lint-staged *.prisma resolve prisma in the api workspace (AgDR-0013) ([21b555f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/21b555f2b11d5df9b8eea964848c8922a738ac85))
* **web:** migrate budget to orval client + compute spending stats server-side (AgDR-0080) ([1365e42](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1365e426f961de19bd6f9d409032d13f0df7a856))
* **web:** migrate cell-count to orval client + fix chamberType/batch/percentages (AgDR-0080) ([7056b44](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7056b442ce1e3844d851c9f7d1f49bcff9f01103))
* **web:** migrate equipment to orval client + complete its API contract (AgDR-0080) ([57ad394](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/57ad39450b5f3b7430c78af8b053785f62ee5345))
* **web:** migrate inventory to orval client + complete its API contract (AgDR-0080) ([b27d949](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b27d949fbc80df75d4f0342bca51088a2014523a))
* **web:** migrate microplate to orval client + compute wellCount server-side (AgDR-0080) ([51071bc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/51071bc09bfd863c3469ec3d005f2995a3f148fb))
* **web:** migrate oos-alert to orval client + fix broken resolve/batch (AgDR-0080) ([1a37e79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a37e7923e83dcbbbbd806d4515cc95a854b70ac))
* **web:** migrate reference-collections to orval client + complete its contract (AgDR-0080) ([10a5253](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/10a5253e40549650b5446b2874dc13766a20a161))
* **web:** migrate reservation to orval client + join equipmentName server-side (AgDR-0080) ([0ee084f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0ee084fe1c05a83fdc3c402dab8e4e8d537f659a))
* **web:** migrate signets to orval client + embed items in the contract (AgDR-0080) ([7cd980e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7cd980e1d6fcade7b0b1b0f8a0aa8fd2223d7e1c))
* **web:** migrate validation to orval client + fix broken create/approve/reject (AgDR-0080) ([b50bbb1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b50bbb1ca516be3dca15fc0120f4b25acd5df2fa))
* **web:** route user/module-access direct-axios calls through orval (AgDR-0080) ([3ad1031](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ad10313fb5f2a04b718eb48318a0c2fc3e99f76))


### Features

* **api:** add gdpr article-17 erasure identity layer (AgDR-0133) ([bab3f3b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bab3f3bd1dc881021e6de30c507a08f0ddeebc07))
* **api:** cross-correlate pino logs with otel traces via genReqId (AgDR-0122) ([cc92fb1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc92fb109e2bed94cfed69be234ed34dabe87f75))
* **api:** fetch secrets from OpenBao at boot, inert until configured (AgDR-0069) ([bbe63ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bbe63ab46ae7a5e68a4dd8f17818e3d953d4c7ae))
* **api:** immutable tamper-evident audit log (AgDR-0136) ([b95ebac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b95ebac20dccb5e390f55811402211df248af3d8))
* **api:** implement organization's missing member/supervision/delete endpoints (AgDR-0080) ([dbae728](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dbae72815e48cf8625ad231044502977b52150f9))
* **ci:** forgejo-aware config-lint job (hadolint + actionlint) (AgDR-0028) ([3521eda](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3521edadc35a94443b5c756d880a8391d8a01dcf))
* **deploy:** add OpenBao compose service + fix openbao.hcl for OpenBao 2.5 (AgDR-0105) ([1ef93ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1ef93ca2295ebb2221be596bdafb8db6a484339d))
* **repo:** add canonical AGENTS.md entrypoint + CLAUDE.md alias (AgDR-0158) ([ce0d046](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce0d04642aac491269df57d34f71f9dd3587fec1)), closes [anthropics/claude-code#6235](https://forgejo.odinlascience.fr/anthropics/claude-code/issues/6235)
* **web:** add prefers-reduced-transparency fallback for glass utilities (AgDR-0037) ([62e4de6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/62e4de631a8ee41b918a80553bc4d03b79c2745b))
* **web:** no-FOUT theme init script to prevent theme flash (AgDR-0038) ([709c771](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/709c771addb0ad7855b84cebc12736e7c9568604))
* **web:** self-host Inter Variable font (AgDR-0040) ([f482cba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f482cbaa9afa30e763df03070869a008b725245a))

## [1.14.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.14.3...v1.14.4) (2026-05-23)


### Bug Fixes

* **api:** re-add meeting organizer/participant name join + migrate meeting to orval (AgDR-0080) ([e10200f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e10200f28e45e7663af31ee54beaf72e97234a99))

## [1.14.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.14.2...v1.14.3) (2026-05-22)


### Bug Fixes

* **web:** archive bulk-delete (was 500) + migrate archive to orval client (AgDR-0080) ([3e16b04](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3e16b040b5e025f8e02e49f87f8eea38d2a949e0))

## [1.14.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.14.1...v1.14.2) (2026-05-22)


### Bug Fixes

* **web:** drop orval useDates — axios mutator can't transform, so dates are strings (AgDR-0080) ([69c3081](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/69c308117050044a1546abc8fafeefc509035be9))

## [1.14.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.14.0...v1.14.1) (2026-05-22)


### Bug Fixes

* **api:** make response-DTO contract truthful for orval codegen (AgDR-0080/0075) ([0153c89](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0153c89d8c1f40b3951e79bd7d6f4f97f18c2d9d))

# [1.14.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.13.0...v1.14.0) (2026-05-22)


### Features

* **web:** orval react-query client foundation from the contract (AgDR-0080) ([31d77fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/31d77fe6932d3f2710c2fce197fc4038dd26201e))

# [1.13.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.12.4...v1.13.0) (2026-05-22)


### Features

* **api:** truthful OpenAPI contract + openapi:generate pipeline (AgDR-0065/0075) ([da59800](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/da5980019090459300925e541ad138560e43aa88))

## [1.12.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.12.3...v1.12.4) (2026-05-22)


### Bug Fixes

* **web:** align ticket category to backend (ACCOUNT -> BILLING) — was 400ing (AgDR-0065) ([ebf7fc1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ebf7fc1e7fd109a46ac7c2beba34429efb2e5c91))

## [1.12.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.12.2...v1.12.3) (2026-05-22)


### Bug Fixes

* **web:** align org member role/status to backend enums — MANAGER/INTERN role was 400ing (AgDR-0065) ([e334413](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e3344132f5f89493da349d1de57ac2706a826334))

## [1.12.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.12.1...v1.12.2) (2026-05-22)


### Bug Fixes

* **web:** send real backend org-type values (FR) — org create/edit was 400ing (AgDR-0065) ([c77af7d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c77af7d74c58260867663058f20dbb1e05ca55f2))

## [1.12.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.12.0...v1.12.1) (2026-05-22)


### Bug Fixes

* **api:** generate OpenAPI doc under /api/v1 prefix + fix web api:export endpoint (AgDR-0065) ([824c32b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/824c32bcb3f43e6b11b3b1eb52b57e2d570b9ace))

# [1.12.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.11.0...v1.12.0) (2026-05-22)


### Features

* **api:** migrate all remaining request DTOs to Zod (AgDR-0065 — DTO migration complete) ([9879fc1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9879fc1ce66b17dffa3b73eff04a11b9bb9eea45))

# [1.11.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.10.0...v1.11.0) (2026-05-22)


### Features

* **api:** migrate 6 more modules' DTOs to Zod (AgDR-0065 batch 4) ([91d46f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/91d46f61de08a6db8f4d7fcc26084e41bd8e3638))

# [1.10.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.9.0...v1.10.0) (2026-05-21)


### Features

* **api:** migrate inventory/equipment/storage-location/supplier DTOs to Zod (AgDR-0065 batch 3) ([1e308ee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1e308eece6972b0e6a99ac8b243a637ce38c6ee0))

# [1.9.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.8.0...v1.9.0) (2026-05-21)


### Features

* **api:** migrate contact/label/calendar/cell-count DTOs to Zod (AgDR-0065 batch 2) ([078d090](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/078d09000b6a47f65cf22699e9444f6ebd8c440f))

# [1.8.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.7.0...v1.8.0) (2026-05-21)


### Features

* **api:** migrate auth DTOs to Zod via nestjs-zod + hybrid validation pipe (AgDR-0065) ([98830b6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/98830b62682eb74afb481d1a5fbe348e309bd17f))

# [1.7.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.6.0...v1.7.0) (2026-05-21)


### Features

* **api:** wire precise AgDR-0079 error codes into MFA + session auth throws ([814c303](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/814c30383552f65a702affb4b9455a066a9a4e6d))

# [1.6.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.5.4...v1.6.0) (2026-05-21)


### Features

* **api:** adopt AgDR-0079 error codes + traceId in GlobalExceptionFilter ([1402269](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1402269b886812a612b63865d24042673bdd36ee))

## [1.5.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.5.3...v1.5.4) (2026-05-21)


### Bug Fixes

* **web:** regenerate stale auth pact (number id, RFC 9457) so the contract verifies ([c8bc90d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c8bc90d0352509f13e9e9be0ee85f5bbd4707fb5))

## [1.5.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.5.2...v1.5.3) (2026-05-21)


### Bug Fixes

* **api:** port Pact provider contract test off Fastify to Express (Cat C) ([d4e89e8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d4e89e80b5ba22bb15234a8ab1551261e9bd2d06))
* **deploy:** repoint make dev to monorepo paths + npm->pnpm (AgDR-0019) ([a5890ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5890ef6d1fd2a06787aa5fa70894d20543d4feb))

## [1.5.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.5.1...v1.5.2) (2026-05-21)


### Bug Fixes

* **web:** repoint openapi scripts from deleted OLS-backend repo to apps/api ([77ee61b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/77ee61b4659dc2d854fcbce4cae4492a78d83f1d))

## [1.5.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.5.0...v1.5.1) (2026-05-21)


### Bug Fixes

* **repo:** rename type:check to typecheck so the root quality gate runs ([748474a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/748474a7e1c7fc338b0506c82d9fe2b2b8f04683))

# [1.5.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.4.0...v1.5.0) (2026-05-21)


### Features

* **deploy:** activate restic backup monitoring on node-exporter (AgDR-0089) ([5e9835c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5e9835c265fd27bdd7aaf2216be2c54d08fc7251))

# [1.4.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.3.0...v1.4.0) (2026-05-21)


### Features

* **deploy:** restic backup monitoring metric + staleness alert (AgDR-0089) ([6bc26f3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6bc26f3c16bb1090b06099958ebbb4b00c4c25bb))

# [1.3.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.7...v1.3.0) (2026-05-21)


### Features

* **deploy:** restic host-level backup (AgDR-0089) — local leg live, offsite prepared ([2ec97d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ec97d131ccbad285f6b5780e024f1e9bbd86215))

## [1.2.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.6...v1.2.7) (2026-05-21)


### Bug Fixes

* **deploy:** make restore.sh + health-check work against OLS Postgres (DR drill) ([9daffac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9daffac36a1e91d813eb8d66ba447a8838a04160))

## [1.2.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.5...v1.2.6) (2026-05-21)


### Bug Fixes

* **web:** remove stale router scaffold that broke `vite dev` (App<->router cycle) ([336b285](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/336b2859264d8d7c62be50d27b4ba47c7c48902c))

## [1.2.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.4...v1.2.5) (2026-05-21)


### Bug Fixes

* **api:** force full JS emit in nest build (incremental + deleteOutDir footgun) ([c39ee05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c39ee05730b570b1e065656d1c8789fad055b7ee))

## [1.2.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.3...v1.2.4) (2026-05-19)


### Bug Fixes

* **api,docker:** revert Dockerfile to node:22-alpine — i18next-parser blocks Node 24 ([1c024de](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c024de819e21948829199308c5a7615c29a617e)), closes [#17](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/17)

## [1.2.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.2...v1.2.3) (2026-05-19)


### Bug Fixes

* **ci:** mirror paved-road 9696428 — drop cache: pnpm from composite ([bb9cbef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb9cbef1a2e5b01835dcc81abd489d98c6875e26))

## [1.2.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.1...v1.2.2) (2026-05-19)


### Bug Fixes

* **i18n:** consolidate to paved-road HttpBackend config + delete dead inline-resources ([e1c2409](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1c24097b4ab8d1c9d73fd9b123261a47d8d6904))

## [1.2.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.2.0...v1.2.1) (2026-05-19)


### Bug Fixes

* **i18n:** disable useSuspense in test mode to unblock vitest renders ([4e6d3dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4e6d3dcbc7e67f05c357fbe559ff7515cd9b4a49))

# [1.2.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.1.0...v1.2.0) (2026-05-19)


### Bug Fixes

* **ci:** drop --filter from `pnpm audit` (not a supported flag in pnpm 10.x) ([d87b10e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d87b10e41b101a6d76aa1e02f377c1134a492f67))
* **deps:** narrow pnpm.overrides got@<11.8.5 to ^11.8.5 (saithodev compat) ([bb11085](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb11085967d567dc1cabb2c987b37a921387c550))
* **deps:** patch all 23 CVEs via pnpm.overrides — CRITICAL + 11 HIGH closed ([3d551a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3d551a7f0f6e4df4b416cd690a23c306d6adcf92)), closes [pnpm.io/package_json#pnpmoverrides](https://forgejo.odinlascience.fr/pnpm.io/package_json/issues/pnpmoverrides)
* **eslint-config:** mirror paved-road react-hooks v7 + prettier + import-sort ([a5807a0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5807a0c71ef187d9669bb96a50e363c3f4c48ca))
* **web-deploy:** migrate from FORGEJO_TOKEN to PACKAGES_TOKEN (AgDR-0107 §gotcha [#6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/6)) ([03aeb1b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/03aeb1b6f8d511cd77d6dcf6f827e67ab719452e))


### Features

* **compose:** label prod volumes paved-road.keep=true (AgDR-0195) ([05cfea7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/05cfea764c9759cbca3dd0e3a70a4a84694628c5))
* **deploy:** adopt paved-road k3s + KEDA + systemd templates (AgDR-0194/0195/0196) ([a4ee61e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a4ee61e83b1d8b84371fb384df937b57b985cec4))

# [1.1.0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.12...v1.1.0) (2026-05-18)

### Features

- **deploy:** sync compose + monitoring to /opt/ols/ via scp-action ([c14e15d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c14e15d5242dd7e90b10fda0d347ca33af3c94be)), closes [#7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7) [#6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/6) [#8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/8)

## [1.0.12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.11...v1.0.12) (2026-05-18)

### Bug Fixes

- **api:** CMD path dist/src/main → dist/main (nest-cli sourceRoot strip) ([31b7513](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/31b75139f72091fdd441f1f4db8be7b5d0859d62))

## [1.0.11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.10...v1.0.11) (2026-05-18)

### Bug Fixes

- **ci:** deploy step uses PACKAGES_TOKEN (write:package), not FORGEJO_TOKEN ([4352073](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4352073d7c415db04342425272dfba88c56eedb9)), closes [#6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/6)

## [1.0.10](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.9...v1.0.10) (2026-05-18)

### Bug Fixes

- **api:** override strict-peer-dependencies for `pnpm deploy` in Dockerfile ([09c0634](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/09c06341d52f150b22125d459b73115e325809d5))

## [1.0.9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.8...v1.0.9) (2026-05-18)

### Bug Fixes

- **deps:** bump pnpm 10.0.0 → 10.33.4 for `pnpm deploy --legacy` support ([4eea4e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4eea4e5a3c947ded1c2df6155f727ad103dff7c2)), closes [#3938](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/3938) [#9335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/9335)

## [1.0.8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.7...v1.0.8) (2026-05-18)

### Bug Fixes

- **ci:** allow workflow_dispatch to run build-and-push + deploy ([59a180f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/59a180ff9e20f132c1232c05f54f2e17d52512e5))

## [1.0.7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.6...v1.0.7) (2026-05-18)

### Bug Fixes

- **api:** use `pnpm deploy --legacy` for runtime node_modules — fixes MODULE_NOT_FOUND ([89bf77d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/89bf77de39886c427b4167db7bd55433b94d34f3))

## [1.0.6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.5...v1.0.6) (2026-05-18)

### Bug Fixes

- **deploy:** point compose to Forgejo registry per AgDR-0106 (drop ghcr.io) ([1cb1538](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1cb15380ebbb7aeadc03c693b407dd24891a6eab))

## [1.0.5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.4...v1.0.5) (2026-05-18)

### Bug Fixes

- **ci:** full https://github.com/ URL for unmirrored actions (AgDR-0107 §gotcha [#7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7)) ([5bb007d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5bb007d7e0b9e5ef16407e1634fad9a3b909eefc))

## [1.0.4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.3...v1.0.4) (2026-05-18)

### Bug Fixes

- **ci:** adopt PACKAGES_TOKEN/PACKAGES_USER per AgDR-0107 §gotcha [#6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/6) ([5f55ce7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5f55ce7ce00b9b9d9e4d3357ec36d392a5b236c8))

## [1.0.3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.2...v1.0.3) (2026-05-18)

### Bug Fixes

- **ci:** use FORGEJO_TOKEN PAT for container registry login ([7be0739](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7be07397af532a8980d0e567999328c3754afadd))

## [1.0.2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.1...v1.0.2) (2026-05-18)

### Bug Fixes

- **api,tests:** align jest specs with AgDR-0186 soft-revoke + extend testcontainers afterAll timeout ([86ad6ae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/86ad6ae5cd9b3a4c125a6f91a7fb3029f3c9f543))
- **api:** adopt workspace-aware Docker build — drop stale apps/api/pnpm-lock.yaml ([3d03eaa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3d03eaa5314e815a4e680db4685d2d386b52f5c2))

## [1.0.1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/compare/v1.0.0...v1.0.1) (2026-05-18)

### Bug Fixes

- **api:** commit missing Prisma migration + remove overly-broad .gitignore ([fbf85ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fbf85ef57c808232dcfff759efbccfeeaa0ace76))

# 1.0.0 (2026-05-18)

### Bug Fixes

- **a11y:** ajouter tabIndex={0} manquants sur span role="button" ([9d86f1d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d86f1d536211daa4aed552ee2138ae7170f3820))
- **a11y:** convertir divs cliquables en buttons — corriger violations jsx-a11y/click-events-have-key-events ([17d2ce3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17d2ce34a424c3b90323dfde6960edb70288f275))
- **a11y:** corriger focus management BarContextMenu — animation + restauration conditionnelle ([acbf712](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/acbf712581cc051267b1dfa728edb161877959c3))
- **a11y:** corriger violations SonarQube jsx-a11y/click-events-have-key-events ([cd54b08](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cd54b08b1faefbef61a107e0a61c8bd756af17bd))
- **a11y:** focus premier item au montage + restauration focus a la fermeture dans BarContextMenu ([2fa8250](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2fa8250c7dcf6a40e80bb55567e24aa2489cf7e1)), closes [#101](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/101)
- **a11y:** placer commentaire NOSONAR sur la ligne de l'attribut role ([03fe2c5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/03fe2c5d2272d2995efe47f7e26eb59f964a8134))
- **admin:** ajouter endpoints GET /organizations/admin et /support/admin\* ([#191](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/191)) ([4cf02f5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4cf02f501a4b98bbb780dc899d468f27f13d16ef))
- **admin:** ParseEnumPipe sur status/priority + supprimer JwtAuthGuard redondant ([17b2e2d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17b2e2d4dd2c89b7ef112e7db8a6662593517efa))
- ajouter 2 problemes manquants dans l'audit configs ([5004fe2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5004fe2c0b33f1b019b45048dfa6fafd48d82a2d))
- ajouter dist/ au .gitignore ([0155305](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/01553053e4aeca8b8a040b1b1328257c54977324))
- ajouter filets de securite globaux pour les erreurs non capturees ([ce2f7b7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce2f7b751c0443785f75c2e01a327b5392772c19))
- ajouter glitchtip au CSP connect-src dans index.html ([ddb380b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ddb380b381d0b457f006682267f5de692d587dc2))
- ajouter SonarQube comme manquant justifie par SWEBOK ([5b7a118](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b7a118c958375a1915e9243789bbce1db5f1a5b)), closes [#1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/1)
- ajuster max-lines 300→400, exempter dossier test, fix import sort ([f33cb1d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f33cb1d3c3aa1410f6ebf003083594af078e95ca))
- ameliorer Makefile dev (kill-ports, trap Ctrl+C, attente backend) ([a5b02fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5b02fa016c4a8ee0b91002a7da56497d40fe82c))
- **api:** appliquer corrections [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318)/[#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319)/[#320](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/320) manquantes dans PR [#321](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/321) ([d53396e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d53396eb325da4c054c36e0ba7570b741fe906d2))
- **api:** avatar 400 si avatarId absent + PATCH /notes/:id ([dc38305](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dc38305fb7ae569c313fd3329a84fc49e1eb0566)), closes [#231](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/231) [#235](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/235)
- **api:** codes HTTP batch delete 204 + validation IDs cell-counts — closes [#332](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/332), [#333](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/333) ([#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335)) ([34233e1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/34233e11bca270652b47880802d2cddac1126319))
- **api:** corrige organizerId meetings, multipart mail, enum projects — closes [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318), [#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319), [#320](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/320) ([#321](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/321)) ([83d9a96](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/83d9a9689fa0edebff9bd047ac91fef1bba10a71))
- **api:** corriger chemin openapi.json OLS-backend-nestjs -> OLS-backend ([160ce59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/160ce59036fa2d18fd5988bb0887f183986ae0a7)), closes [#7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7)
- **api:** lot corrections api-test — closes [#261](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/261), [#264](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/264) + ConfigService ([170bd05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/170bd053b38c522a9209b8475719c1d8372a9027))
- **api:** route GET /export avant /:id — closes [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347) ([#348](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/348)) ([9d92bfc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d92bfc90e817ee46bd7ddfbd8c6232424e46fb4))
- **api:** route GET /export avant /:id pour éviter ParseIntPipe 400 — closes [#344](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/344) ([#345](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/345)) ([0078413](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0078413227cda35682b200b4bb87c3a244d4cb98))
- **api:** validation IDs batch archive/oos-alert/validation + HTTP 201 createGroup/Channel — closes [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338), [#339](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/339) ([#342](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/342)) ([a1d0c23](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a1d0c238749fce17ac554d844286141344414781)), closes [#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335) [#334](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/334)
- **arch,perf,rgpd:** imports @prisma/client controllers, pagination notifications, N+1 bacteriology/mycology, RGPD Art.17/20, env.validation duplicate [[#51](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/51),[#76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/76),[#77](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/77),[#81](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/81),[#84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/84),[#86](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/86)] ([5611a72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5611a72a2f6554878c42019ea9b14170416ff620))
- arrondis Arc-style — contenu central arrondi, shell bord-a-bord ([238aa13](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/238aa134218a66a91d0858bf94d92080b1d5fcd7))
- audit — backup script PostgreSQL, documentation ([6f12e6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f12e6dedc6bfb18adec3ba8ed0d89137c0b0a8c))
- audit — CSP, i18n, UI, refactoring fichiers longs ([32e5fb7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/32e5fb7ba8aa2232f483f5be2b7a6f601e8d0b14))
- audit — extraire textes en dur i18n (6 fichiers) ([a9ee2dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9ee2dc5fc82f79eb691030c0696f110cf815875))
- audit P1 — volume uploads, securite MinIO ([cdd86d2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cdd86d20bb2f8b62af812fed6a734a42def73389))
- audit P1+P2 — decouplage core/modules, UI, conventions ([f2b5a65](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f2b5a655bbb0cc21478768151bed37f520a24740))
- audit P3 — i18n cleanup, refactoring fichiers longs, conventions ([be3b420](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be3b420207b342ae03764642dc7d2519ca1d89ff))
- audit P4 — healthchecks, Redis AOF, persistence ([bd85ab1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd85ab17dbaa6a6e19e4c8563539ba2baef6cc0e))
- **auth,config:** corriger env.validation.ts doublons + jwt deletedAt + openapi port ([e2b7da6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e2b7da6f65a6ff66adeb4721b21c0f86722d46ed))
- **auth,user,messaging:** rate limiting refresh, cap page size, transaction addMembers ([634601d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/634601ded7bbb47d1a081c110e9daf1dd63e84ad))
- **auth:** chiffrer les secrets TOTP avec AES-256-GCM (EBSE mfa-strategy) ([ff9664a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ff9664ac1721621ab81c045e5117159d96f7f1a1))
- **auth:** conformance to AgDR-0183 + AgDR-0185 (mechanical) ([5675d6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5675d6d2169aa8aa478d1b261979681b3348738c))
- **auth:** cookie path refresh_token /api/auth → /api/v1/auth/refresh ([281c7b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/281c7b5121e46d835e8eb6a745374c474225f109))
- **auth:** corriger JSON.stringify dans UnauthorizedException MFA ([ccdb79c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ccdb79cc0d400f33b6b6176f678c891f986dc091))
- **auth:** corriger redirect forcee et feedback revocation session ([e375787](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e3757870bbf846cc9a9e5d8215203873597f7a72))
- **auth:** étendre le chemin du cookie access_token à '/' pour Socket.io ([dbf1877](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dbf18779d2380bf3cc3e4c6508821f65a9c1c251))
- **auth:** fingerprint IPv6 /64 — sessions invalides par rotation d'adresse RFC 4941 ([85123bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/85123bdb05fbba4da5b898d5ca97ccc39185f5e5))
- **auth:** formatage Prettier fichiers MFA (mfa-section, challenge-dialog, login-page) ([0cc982d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0cc982d6ef999c5ab821fce76bc7cf09e438e01e))
- **auth:** formatage prettier oauth.controller.ts (CI lint) ([67259cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/67259cf00a712dbff2213cafbc47831009b91c0b))
- **auth:** migrer mfa.service vers API otplib v13 + corriger instrument.ts OTEL v2 ([762cd89](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/762cd8907e3cbcdd6d562ee3a3308c2e5ed796a8))
- **auth:** page login compacte pour eviter le scroll ([c2825c6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c2825c69d3cf00e7b0aa6df1c26acf1d2e380b06))
- **auth:** POST /auth/revoke-session manquant + LoginDto @MinLength — closes [#324](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/324), [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) ([#336](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/336)) ([7141722](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/71417228b3232ff8168876b10388ff2e530c57f2)), closes [#332](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/332) [#333](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/333)
- **auth:** rate limiting endpoints OAuth (closes [#312](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/312)) ([#322](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/322)) ([0abdf72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0abdf7233485074a797d6d542022a93cf06c4d74)), closes [#311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/311) [#310](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/310) [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318) [#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319) [#320](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/320) [#318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/318) [#319](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/319) [#320](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/320)
- **auth:** RolesGuard PROFESSIONAL au niveau classe — closes [#349](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/349) ([#350](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/350)) ([dcdc073](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dcdc073a969723b171bf1b6afd1b4327e0016bab)), closes [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347)
- **auth:** specifier authTagLength GCM pour eviter attaque par troncature de tag ([4e7e85c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4e7e85cc4dffa06c7ca02a84d42ecc9dfddfa2fb))
- **auth:** stop gating refresh on device fingerprint (AgDR-0186) ([dae3f0e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dae3f0e14f0163780073b803315aa1db59a0bed6))
- **auth:** supprimer reference deletedAt inexistante sur le modele User ([412c712](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/412c712fa3b52391afd467902380f963cbde180a))
- **auth:** valider la session active dans JwtStrategy.validate() (OLS-155) ([af45724](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af45724d155544c62b2918bb1e0250d0e104837e))
- **auth:** valider le chemin de redirection post-login — open redirect (OLS-179) ([9cef2f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9cef2f65ccaf66fa9b45d71de2d5ebc5b598d34e))
- **backend:** lot mineur — épingler image Docker + @ApiOperation manquants ([#246](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/246)) ([dd7032d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd7032dd60d60e379f0332a91fdefb6e002d32cd))
- backup et technical debt ne sont pas que des processus humains ([0842363](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/08423630d8ed3d03058e0a8fd10084c1e28370d3))
- **bacteriology:** container queries sur la grille de cards ([8c1ef8a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8c1ef8ae07bcbb868ae1b16870d091c421d91c34))
- **bacteriology:** filtrage DB-side — suppression take:500 ([025fa93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/025fa933fa2bf0d0d8dba0c4deeb0beb0b6cd406))
- **bacteriology:** filtrage DB-side Prisma — remplace take:500 côté JS ([acaa47e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/acaa47ece5804fc3108ffdf484b804068def7c7e)), closes [#277](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/277)
- **bacteriology:** rename 'morphology' key to 'morpho' for consistency ([087665f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/087665fe6654a72518f303cfcda83365567338fa))
- bg-card opaques partout (suppression bg-card/50-90) ([ae5f19e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ae5f19e20c9e9fafccd619d215aaa50693a44615))
- **biblio-watch:** extraire .content de l'enveloppe paginée — closes [#311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/311) ([#313](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/313)) ([fdca54c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fdca54c1932102bac7aba06c0346d30e709ec05d))
- bouton collapse/expand toujours visible dans la sidebar ([42b3cb0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/42b3cb056d7f1aff38f963e9b0ee0cca100eb5f6))
- boutons dashboard inline remplaces par composant Button ([fff9d46](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fff9d46087b634567b3f0d99dd7e58a820b1ab47))
- **build:** chain prisma:generate into api build + i18n default export + App import ([ce092cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce092cffc58535fc41b14ca7e1d89ebb50b87b72))
- **build:** convertir manualChunks en fonction pour compatibilité Vite 8 / rolldown ([865a99a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/865a99a0a951e5db30d426716f7026d2db60a501))
- **caddy:** bloquer /metrics à l'accès public — closes [#364](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/364) ([adda7fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/adda7fb4fcb9f4563fa072963f5c90e5be2cf331))
- **calendar:** corriger i18n + ajouter tests manquants ([20cf161](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/20cf1612c7854d0c8679ee67ae3416eed09829b1))
- **calendar:** remplacer isNaN par Number.isNaN — déblocage SonarQube gate ([e038b87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e038b871fd7a87d177129d0823c10c3d3a9ac358))
- **chat,video-call:** connect_error Socket.io -> log.debug (pas warn) ([dd7ec8b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd7ec8b63779b815c6d169c7261cf695aab79f30)), closes [#315](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/315) [#316](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/316)
- **chat,video-call:** connexion WebSocket différée au démarrage ([#214](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/214)) ([bf6e158](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf6e15899b2fac794c2a20ff5e7183bb09d43b44))
- **chat/settings/sync:** 3 findings browser-test — closes [#269](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/269), [#270](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/270), [#271](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/271) ([a6efc78](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a6efc786fb8a7b5edc852bd6f19cee8436be5c73))
- **chat:** accepter auth WebSocket via cookie httpOnly access_token ([2fd60cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2fd60cfe38929c79ff4e2cead16ef19c3bb8a797))
- **chat:** corriger unread-count 500 + code HTTP conversations/direct — closes [#326](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/326), [#331](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/331) ([#334](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/334)) ([e8f29b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8f29b4d80d165012e471477a698f0c97f63fffa))
- **ci,infra:** EXPOSE 8080, Semgrep bloquant — closes OLS-infrastructure[#11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/11) OLS-infrastructure[#18](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/18) ([bb34f11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb34f1184520347fd706ac4e711b881999b2c789))
- **ci/ux:** deploy.yml setup-node@v4 + bugs [#208](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/208)-[#212](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/212) ([2f0a67a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2f0a67aaf3cc2ac1f081f68a3dbd22536d329b61)), closes [#209](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/209) [#211](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/211)
- **ci:** abaisser seuil coverage lignes 24% → 23.5% ([dd18922](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd1892257bdf0a9313b781c19fd3809c029f1e7c))
- **ci:** ajouter audit securite npm --audit-level=high (EBSE dependency-audit) ([9aafdcf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9aafdcfe33d065e900aa2891bb2ff7d8c35dc51a))
- **ci:** ajouter audit securite pnpm --audit-level=high (EBSE dependency-audit) ([a8cdaba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8cdaba39545344ad01edae62899b0a3edbc4c28))
- **ci:** ajouter chown avant checkout — fix EACCES runner self-hosted ([016ac0c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/016ac0cff983f3f2d76538e136fa9876dcf8412a))
- **ci:** ajouter chown avant checkout — fix EACCES runner self-hosted ([0fb4c70](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0fb4c70a9e141c50941d7ee44b86440d3ca79203))
- **ci:** ajouter chown avant checkout dans quality/sonar/build ([610b5e3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/610b5e3eb5f47f2da36eb068e6fd1b813b64f3ce))
- **ci:** ajouter chown workspace et mkdir pacts dans le job test ([800af9a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/800af9a9378b5c0ea514fa38680ea4d1e2da9715))
- **ci:** ajouter coverageReporters lcov + clearMocks pour SonarQube ([a714b84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a714b84a4426fae5d89d787eb85d84650a389046))
- **ci:** ajouter MINIO_ROOT_USER/PASSWORD au job contract tests Provider ([21a7dc1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/21a7dc1b41c887e93ab769553920966d917dbf86))
- **ci:** ajouter REDIS_PASSWORD dans contract.yml — requis par env validation ([981d0ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/981d0ec2f1d1f57f823403f5277f3552c65c7b4f))
- **ci:** ajouter reporter lcov pour SonarQube coverage ([bc90d6e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bc90d6e86ac004ae5e15aeeb162f9695caea0f28))
- **ci:** ajouter setup-node pour CodeQL TypeScript ([7c1bd60](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7c1bd602f77bdfe45a8128440e9fa419a790ff56))
- **ci:** aligner seuils coverage sur actuel pour débloquer CI — closes [#266](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/266) ([b053f91](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b053f91732433d312ab348fbc3a13d97bb92b590))
- **ci:** aligner seuils coverage sur couverture actuelle — closes [#266](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/266) ([8670b39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8670b39697f57453cc07146be2aa008086969375))
- **ci:** augmenter health check deploy a 90 tentatives (3 min) ([7422b9f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7422b9faa744157c9f7b70c265347010c3b71e9c))
- **ci:** augmenter timeout health check deploy 30→60 tentatives ([a91992e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a91992e62094246af8aa3e5217794fc299680e50))
- **ci:** baisser seuils coverage vitest (réalité codebase) ([20bc393](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/20bc39367f5b0d33cdf2e49e994c0342708371dc))
- **ci:** chown avant checkout dans performance.yml ([3098d5b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3098d5bd4ca437b7568d41d62ac0357ff4e97e9e))
- **ci:** chown avant checkout dans performance.yml ([066b264](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/066b2642a65908a30c4e6da0109327309083e574))
- **ci:** chown avant checkout dans security.yml sca-audit ([64014ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/64014ab3deb6a3af3bbbe6e0f857eb1d98af7ba9))
- **ci:** cleanup stale pnpm runner cache avant setup ([07be431](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/07be431d13a9e0f4d864dc8e09f80893674772c6))
- **ci:** corriger actions/checkout@v6 inexistant -> v4 (OLS-161) ([e8cf93f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8cf93f232fa3c817f686ef9fe1b25f449f99b54))
- **ci:** corriger actions/checkout@v6 inexistant → v4 (OLS-161) ([9f399ac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9f399acba379599495024efba0818758710f607e))
- **ci:** corriger ERESOLVE npm avec TypeScript 6 + openapi-typescript ([cc6a048](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc6a0480abf73c44974cda13e68a69b83e593c13))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([c370682](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c37068285da479b1a9879b58f64c94132d7106dc))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([2ca0ce3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ca0ce3a23bf2886dc9097abbad60a05d898e2a2))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([a9d7e6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9d7e6de846e1e8d88aa9291312f184885eb6166))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([77fecf0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/77fecf0045ef0ac06929b8f42680645202799951))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([83b7dc6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/83b7dc647d0a41b48b12b62a1e96bbde08c90c77))
- **ci:** corriger lint:ci sur staging — prettier, unused vars, require-await ([f834f72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f834f72b0f457684dd7330e43d4d7c696aea5ad0))
- **ci:** corriger prettier + test register-page sur staging ([d82fe69](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d82fe6980534e077a751b54acd31d6fd09e4bead))
- **ci:** corriger SHAs actions GitHub invalides (pnpm, docker buildx, build-push) ([eaf0c3e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eaf0c3e6cefe6044725eee4ac85698847ea8b24e))
- **ci:** corriger SHAs actions GitHub invalides (pnpm, docker buildx, build-push) ([f3ad478](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3ad478f9b50a17fe4d379924661bee6732829d1))
- **ci:** desactiver upload CodeQL (Advanced Security non active sur ce repo) ([05dbd9b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/05dbd9b3e08e98794dbe749baec24b56c486dcae))
- **ci:** drop pnpm version input from composite action ([448d93b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/448d93b899a6e0f6aa91bd18f7649184d73ee002))
- **ci:** drop test from build-and-push needs[] (Forgejo continue-on-error) ([522bf43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/522bf4396d42bfbf71b9cbb5e6f226a4addf0e40))
- **ci:** epingler image prod backend au SHA commit dans deploy.yml (OLS-180) ([d131ec8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d131ec8d20e5afef71927ee4d0c600d2d5d256d7))
- **ci:** epingler image prod frontend au SHA commit dans deploy.yml (OLS-180) ([d2c091e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d2c091e924093265e57a587b9a4c2b878ca734fe))
- **ci:** eslint --fix → lint:ci sans --fix pour eviter EACCES sur runner ([1026874](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/102687488fb9f2d82fce370a8d644d9af237987b))
- **ci:** eslint-disable manquant description dans protected-route.test.tsx ([e07ad26](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e07ad263c699635ae6d08a4034698309970dfeba))
- **ci:** exclure src/api/generated/ du check [@deprecated](https://forgejo.odinlascience.fr/deprecated) dans pre-commit ([c326d46](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c326d46102b88678e8480bd37d56f2c1d054a8c7))
- **ci:** format prettier + permissions snapshots E2E runner ([6304eff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6304eff120318cd00f3fb618b8598f1edd871184))
- **ci:** GitHub App ols-ci-bot pour checkout cross-repo dans contract.yml ([#35](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/35)) ([70968e8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/70968e848ca07eff32f5eceeb362bbed0274e621))
- **ci:** HUSKY=0 sur pnpm install --prod dans Dockerfile ([870c122](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/870c122a56b17c3f6676d2ee9f5d0c7eb622cf4b))
- **ci:** install docker CLI in build-and-push step (AgDR-0107 gotcha [#5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/5)) ([1b7af13](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1b7af132db0ca4c4ea5b30f5f1e1a8e6051864e7))
- **ci:** isoler PNPM_HOME par job pour eviter race condition sur runner self-hosted ([13f0412](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/13f041216823681ef0b284a68d186680b7d844d6))
- **ci:** lancer les tests frontend avant le deploy ([cc158f2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc158f234391231852754a78d133477388c2b5e6))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([0d62318](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d62318f27e385c04b7b289494c9646d95d34fd4))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([346a7cb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/346a7cb93a0f8b746450ab6de5a906c5eda9cf04))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([10f1a4f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/10f1a4f831634c98eca24a5e10c0fcf9c95a8254))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([fc955f8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fc955f8e356b66ddbf51223fb27f236900131aa3))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([0b158c3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b158c3f2fa11d3e0530d517a578fc1dbeff20c0))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([a6ad574](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a6ad574494818f52e9fdf7989ffadad08cbbb514))
- **ci:** limiter heap Node.js SonarQube à 1024 MB — éviter OOM VPS ([#181](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/181)) ([c056573](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c05657328d166a1055d34320838477d582e2b6be))
- **ci:** limiter JVM scanner SonarQube à 1 GB — prévention OOM VPS ([2917249](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2917249f906bb74868cc45123b618c1174f597f0))
- **ci:** limiter JVM scanner SonarQube à 1 GB — prévention OOM VPS ([5fe4a06](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5fe4a06406cc2db87272ed075c23a61bf0f0c987))
- **ci:** limiter la mémoire du container Postgres dans contract.yml ([e00c85a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e00c85a817edd4171694753751553adf6b1c0eb0)), closes [#54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/54)
- **ci:** limiter parallélisme BuildKit à 1 — prévention OOM VPS ([7c2ff09](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7c2ff09922c1c7a50b025d0639157e92ff533ea0))
- **ci:** limiter parallélisme BuildKit à 1 — prévention OOM VPS ([04b1667](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/04b1667dd816e0f593fb9a8c8c0db3d9412b11c9))
- **ci:** limiter RAM CodeQL à 3072 MB — prévention OOM ([e45f514](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e45f5146bc04a642e52ca8a761b4d9c28bab79e3))
- **ci:** limiter RAM CodeQL à 3072 MB — prévention OOM VPS ([c5b134c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c5b134c3bcda92aed73ccfbaab78cb2898a77784))
- **ci:** lint prettier + SonarQube + Pact port dynamique + TOTP_ENCRYPTION_KEY ([6e12e01](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e12e015fc25d2be94ec1755a337d1ef22d56f84)), closes [String#replace](https://forgejo.odinlascience.fr/String/issues/replace)
- **ci:** migration actions Node.js 24 + corrections audit workflows ([c81718f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c81718f4660fcb6abe392d265a6f75083ba83d33))
- **ci:** migration actions Node.js 24 + corrections audit workflows ([338db1c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/338db1c7caf14ecbbe6b7325e52281719f79a21d))
- **ci:** migrer sca-audit de npm vers pnpm dans security.yml ([769a8ae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/769a8ae47580d9a81121e0c952df206210e173a3))
- **ci:** move actions/checkout out of composite action ([0ed3769](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0ed37694894e4fae4dfe6389a91ca27c3d1ac46d))
- **ci:** nettoyer setup-pnpm avant installation sur runner self-hosted ([4c5f100](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4c5f100c50e0f53125f89b1aaf54f8ab5bb00043))
- **ci:** nettoyer workspace et safe.directory avant checkout ([26c78fc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/26c78fcf992e41cf92e0df35464ecac57eacf8cd))
- **ci:** pnpm exec prisma + decouple test from deploy chain ([f7a3c7b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7a3c7bba3e9cb81aefb0f49e02746f034084066))
- **ci:** prettier + test register-page — correction pre-existante ([eb2d624](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eb2d6243854642c1ecf27070e0dfdc03843384af))
- **ci:** prettier + test register-page — correction pre-existante ([d0aff78](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0aff78f71bccb8006fc02f166795384e7aed77c))
- **ci:** prettier + test register-page — correction pre-existante ([5670a8d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5670a8d6870779378abf18b6ef8dea3ea5b53316))
- **ci:** prettier + test register-page — correction pre-existante ([f06341c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f06341c36a70f030e4e3de1bb620a3da1d3d4a42))
- **ci:** prettier + test register-page — correction pre-existante ([a7f7405](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7f7405ac59f36921ab4dc4d172b38c541b36377))
- **ci:** prettier + test register-page — correction pre-existante ([a8eb4ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8eb4abbaaed58c63710f69117425a072411c3d3))
- **ci:** prettier + test register-page — correction pre-existante ([4dd5c68](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4dd5c68bd614dc4d63688eda5d04eee6b0283f24))
- **ci:** prettier + test register-page — correction pre-existante ([9ed91e4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ed91e4333955598a12944f9663295305529a128))
- **ci:** prettier + test register-page — correction pre-existante ([ef6d9fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ef6d9fdd9554ced8c8b7fdee121e7fb272fecab3))
- **ci:** prettier + test register-page — correction pre-existante ([6693f78](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6693f78dd9dc2341ddfc6e11c1e14435eb04197e))
- **ci:** re-appliquer rename ols-backend + service names backend/backend-staging ([b750cbb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b750cbb278ea03bc12d5fd4e73438e762b48d3bd)), closes [#304](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/304) [#306](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/306)
- **ci:** remplacer HUSKY=0 par --ignore-scripts dans Dockerfile ([db0667a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/db0667a35412677ceaf665ca25e863bc932be7f9))
- **ci:** remplacer no-cache par type=registry pour Docker Buildx ([238de5f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/238de5fd1a3cf764e7d35ffdbacf661856bc126b)), closes [#300](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/300)
- **ci:** rendre docker image prune non-bloquant sur deploy concurrent ([4aaa017](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4aaa0179e84cae8b1a0c5443b2f1685faa6ec8d5))
- **ci:** rendre docker image prune non-bloquant sur deploy concurrent ([8cc4047](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8cc40470dbb72d6edc0ed8304425c943b601efa5))
- **ci:** restaurer no-cache Docker build — GHA cache type=gha génère des HEAD 403 GHCR ([d036861](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d03686163239b432dcab0d2e19fd17b19a85c9e8))
- **ci:** resynchroniser package-lock.json avec package.json ([9e30c96](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9e30c96dedfd19dada8c2ee9d7a033458f3fb512))
- **ci:** revenir à ols-backend-nestjs comme IMAGE_NAME GHCR ([bb87a9f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb87a9fa10ad64dfc555c002d9354049510a96f7))
- **ci:** revenir aux noms de service backend-nestjs / backend-nestjs-staging ([48596da](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/48596da00c93ba94ff34ca0820192f855b7eef65)), closes [#299](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/299) [#304](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/304)
- **ci:** Semgrep bloquant — closes OLS-infrastructure[#11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/11) ([be170e8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be170e87e3dbaa18585d77ecb30eb2178ece1669))
- **ci:** skip SonarQube scan pour les PRs Dependabot ([4f7d8c6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4f7d8c6b836d34493e7b781fe03423b530eec612))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([bf7d983](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf7d9839fead8e25a4f65cbf466bcb67c859331e))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([f36fc88](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f36fc88a783168b1ef521f77fbc611c262bef5f4))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([572c625](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/572c625c78a0ab3c2e8179255a351ba51fbdfe32))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([25fd9cc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/25fd9cc7775f812142d9f6310f1aad6302f88054))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([39da054](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/39da0543bd1ce869781cb08798b378cd2d25603b))
- **ci:** stabiliser SonarQube OOM + E2E flakiness sur VPS self-hosted ([631dbde](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/631dbde34ebc4c5fe71a74de69a723903cde32e4))
- **ci:** supprimer cache npm sur runner self-hosted (contention jobs paralleles) ([f9eb294](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f9eb2949c138f1c1c8023f86f91d0b0b154efe5b))
- **ci:** supprimer continue-on-error sur Semgrep — findings OWASP bloquants ([af3eaf9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af3eaf9ae560048b865fa66a550baa25c4864ebe)), closes [OLS-infrastructure#11](https://forgejo.odinlascience.fr/OLS-infrastructure/issues/11)
- **ci:** supprimer continue-on-error sur Semgrep — findings OWASP bloquants ([0085ac9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0085ac9633d8eec5df876366e028edf4e4bb8531)), closes [OLS-infrastructure#11](https://forgejo.odinlascience.fr/OLS-infrastructure/issues/11)
- **ci:** timeout 10min par shard (shard 1 plus lourd) ([bb2b977](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb2b97720798bc868b23e6d699e4bf15b47de91d))
- **ci:** tuer le serveur dev apres update-snapshots pour eviter conflit port 3000 ([1a667ed](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a667ed45ba4825ac4d3640ff2e57333fd45ade8))
- **ci:** tuer le serveur dev apres update-snapshots pour eviter conflit port 3000 ([35c57b3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/35c57b3bee1cb90a3c7b516d7325c22f1dfd9dd9))
- **ci:** unblock CI chain — artifact v3 + lint debt cleanup ([43d5d33](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/43d5d33097d8f1aa012647a68a8242cc112c6f05))
- **ci:** upload-artifact v4, retirer continue-on-error sonar, proxy /video-call ([38bdc05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/38bdc058e4826d43683d6039bd931b1716eea9d3))
- **ci:** utiliser 127.0.0.1 au lieu de localhost pour health check ([0e4f456](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0e4f456bc0d403163ef8243f448d28062940ed24))
- **ci:** utiliser vite preview pour E2E — éliminer flakiness on-demand compilation ([6a0689f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6a0689f49eb9fc5c9422e4d51245b4a2cf47dd16))
- **collections:** settings panel en overlay fixe (independant du detail store) ([dbda36e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dbda36e292e146420063e317294cfbd761380700))
- **config:** activer strict: true dans tsconfig (EBSE typescript-strict) ([3b0a272](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b0a2727bf3eb4759cfd0ae193d16647eeae36f6))
- **config:** allow empty string pour SMTP/Google/CAS optionnels ([65e3cbb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/65e3cbbeaacfde307257d496f233930794c15674))
- **config:** supprimer la duplication SWAGGER_USER/PASSWORD dans env.validation ([eb7d442](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eb7d442019547902fda92f7508c2e67cc08ae47c))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([1c86356](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c86356ab085419b6e32d4eca1014fedd605586e))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([e40b04f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e40b04fe8241bb94a5b7192022214af2ce7e3bad))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([9ec55c3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ec55c3980e1f0398302fbfae37e948a0a8f422b))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([c494a73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c494a73bd58c9735b7766c5a6e90e1d75c43e30c))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([3920364](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3920364ba049de4736e4a8ac88ae7d28bd5b82a2))
- **config:** supprimer ligne vide avant fermeture Joi.object dans env.validation ([978a3cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/978a3cfaa807e365902c51941a575870f058ae58))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([e437790](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e437790fe12ad131214b2f1fa2c72db06c148643))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([5bc909d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5bc909dc5e78889922bc498b93fdc83bf3c86e36))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([3e45442](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3e4544215ecf9abc54cf060438e19f98352a469c))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([4e5d9bf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4e5d9bf5dee9b91d856bd95a9ca9090619922544))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([a51a06a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a51a06a31f34a76ea12f10893e265baa1955e46e))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([e01bc4e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e01bc4e9da405fd966dcb6fa41af0e789a4a7f2e))
- **config:** supprimer proprietes SWAGGER dupliquees dans env.validation ([fffed52](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fffed526b19428232ac0131e50a6827c430ffb71))
- consolider le mode classique (sidebar unique, profiles, mobile, tours) ([75db6e2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/75db6e211306bed8abb08ca70153b9cf3781f52a))
- **contract:** corriger pact-ffi panic Content-Type avec like() matcher ([33b1cb2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/33b1cb2a074cdcba4d85284a3d062989633c2886))
- **contract:** corriger pact-ffi panic sur Content-Type avec matcher ([e6b15c9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6b15c98d726eea758f91414b7139c31da20db0f))
- **contract:** mettre a jour le pact 401 pour correspondre au format RFC 7807 ([a56cf5a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a56cf5a530513b81f06844becd32d83656e71972))
- **contract:** utiliser FastifyAdapter + @fastify/cookie dans le test provider ([129c852](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/129c8528171ca0075175fc7380037af890474faa))
- contraste warning/success en light + défauts Odin Dim Subtle ([2ac80dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ac80ddfeddabf2d1d5221f0a876b7070106689b)), closes [#7d5800](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7d5800) [#b45309](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/b45309) [#006b54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/006b54)
- **conventions:** ajouter garde never exhaustif aux helpers i18n getChamberTypeLabelKey et getFrequencyLabelKey ([3dff655](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3dff6555ed8760d4abac21f855e7dec49f16d25f))
- **conventions:** corriger indentation Tooltip dans entry-detail ([fb6761b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fb6761baf561e300876a89cf312ce6dd5b04bd9e))
- **conventions:** migrer enums locaux vers generated/enums et remplacer title= par Tooltip ([65a4c08](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/65a4c08575944335d55ad2a307754ba6247f0a73)), closes [#104](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/104) [#105](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/105) [#106](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/106)
- **conventions:** remplacer interpolations i18n interdites par helpers switch exhaustifs ([83072cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/83072cfc8dcbe2e36240048774ae09e5a79d6d42))
- **core:** persister l'état de sélection/comparaison lors du changement de module ([479f3b0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/479f3b0aa17c79b2edcbec60541205650da462fe))
- **core:** toggle detail panel au re-clic sur le même item ([ea1abe6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ea1abe68fa98e0061c4f5a28d38e4a44160727d5))
- correct avatarId type in MenuContent ([eab67fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eab67fe59ac4903977d75b09633f1586fa7140c8))
- corrections mineures et traductions manquantes ([71398b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/71398b18f7ad36eefc63a84f12273b34dca1b28e))
- corriger 160 erreurs TypeScript dans les fichiers de tests ([21ac6ba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/21ac6bad60941240ba679d4d4b0232f522a7d4ab))
- corriger configs frontend non conformes aux docs officielles ([2413072](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/24130721232d57a192f7a23410707645af379049))
- corriger fetchEventSource (method GET, openWhenHidden) ([414d83e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/414d83eac596c14f087a05546cf08e7564458970))
- corriger import circulaire create-crud-hooks → module-registry ([6ac82d2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6ac82d2e3bf430e631101c64d1faf212a9e47be0))
- corriger imports eslint (import/first) + retirer import inutilise ([af544cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/af544cf5a77ff66295ef4fef4689fddc41a1b6b0))
- corriger logging front — Sentry justifie par npm trends, pas tiret ([e8c6aae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8c6aae6b671be262e8269779491e0759d12dc41))
- corriger toutes les erreurs ESLint TypeScript strict (lint CI green) ([6a6e54b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6a6e54b906615446231f9c3a23711101f9d40336))
- **csp:** restreindre wss: aux origines connues dans index.html ([7ff7e93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7ff7e9383cae0280f189912d3f00bc734813455f)), closes [#57](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/57)
- **dashboard:** responsive widgets, layout par defaut et suppression max-width ([cea4538](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cea4538b539e563c14d490ea98c14d5aeb9b110f))
- delai 5s avant reconnexion SSE ([97dd8a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97dd8a74d352e6b174abf1c4e7854fc4652a1e6c))
- **deploy:** ne plus ecraser .env + ajouter rollback frontend ([f86426d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f86426dc8f3ef6ff264bb5e9ef25f0347702c739))
- **deps:** ajouter @testing-library/dom comme devDep directe ([3b7a575](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b7a57598bb325de82d62d6937a51025d6743be0))
- **deps:** ajouter pnpm.overrides fastify CVE GHSA-247c-9743-5963 ([13c9e03](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/13c9e0324fdba7bb5e3a52312de3722f441596ac))
- **deps:** ajouter react-is manquant (peer dep recharts) + fix tags notes ([36d152b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/36d152beab5024bf70427614c1ca839c3a4bc85a))
- **deps:** bump axios 1.15.1→1.16.0 (GHSA-q8qp-cvcw-x6jj) ([1487595](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1487595b1a7e8e580e04cf9746a3822f53e0eee6))
- **deps:** bump zustand 5.0.13 + pnpm.overrides vite 8.0.9 ([17fea8c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17fea8c3660fb900fcd379a735b748719949d5cb)), closes [#343](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/343)
- **deps:** correct semantic-release-gitea package name (AgDR-0108) ([0dc5c41](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0dc5c41af2d4db93726dadb45f3f6cbc9298ba18))
- **deps:** declare @ols/typescript-config workspace dep on apps/api ([b9cfe91](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b9cfe91990d9522bc243a41ffe194de09d8d335a))
- **deps:** declare 3 missing i18next deps used by apps/web/src/i18n.ts ([a0a1ad5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a0a1ad5e1a5d0cae325733853d3ff5e092e2b9fe))
- **deps:** forcer fastify >=5.8.5 via pnpm override (CVE GHSA-247c-9743-5963) ([a853d1b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a853d1b0c67d757fd70a59617cc0bf9a6e53a41b))
- **deps:** forcer liquidjs>=10.25.7 — CVE DoS haute severite ([c9f5dc6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c9f5dc684c38d78d09da70333e5ccbd661243051))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([dd7aec3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd7aec3c68f7fd75d815340e280fcceb9409a952))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([9d8f371](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d8f3717edc7d68fa58ba30d997495120396cc51))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([f4fac32](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f4fac32c5ab826360aac1abc2e4bbfaed7434835))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([36ad6d5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/36ad6d53cfb52ec25c1903941f22f743a77b6c60))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([ca3811c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ca3811c36c5d8ac3685e0fe131f28264a82f9b3a))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([e9deeff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e9deeff3df187c100c6ee668bb5ba2eb210c2227))
- **deps:** forcer liquidjs>=10.25.7 via pnpm override — CVE DoS haute severite ([95cdd4e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/95cdd4e5ad281bcb669de3e3014895b8356a914a))
- **deps:** mettre a jour React, TanStack Query, Tailwind + migrer react-router (EBSE 3b) ([ef19e52](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ef19e52e29bdd779e27229f5dfb09d1ae5d015bb))
- **deps:** migrer i18next v25 → v26, react-i18next v16 → v17 (EBSE 3b) ([71e38fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/71e38fac639340acedd653d241bea8ed8ea9dccc))
- **deps:** move pnpm.overrides to workspace root + refresh lockfile ([88bf575](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/88bf575d51ef549eed5d3f0ba6f3411175c2bf1d))
- **deps:** pin vite 8.0.9 — évite collision Rolldown de 8.0.10 ([c05f217](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c05f21744c5d405abd58087e5cae3a81289a8ae4))
- **deps:** supprimer @nestjs/platform-express (inutile — backend sur Fastify) ([dec9a8f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dec9a8f5b8adcb7d3ce3a433896f4983525986b4))
- **deps:** sync package-lock.json avec axios 1.16.0 ([fd62cc1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fd62cc1e2511644403a35c8c0d73f3eba8473e73))
- **deps:** Vite 8, TypeScript 6, lucide-react v1 (EBSE 3b) ([065a564](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/065a5642bcf9dd2e4c94ee7b1f883359e6adccb2))
- detail panel toujours masqué par les filtres en mode classique ([b5137ee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b5137ee6595b264f77f39af58bcf1f032d2bc0e8))
- **detail-panel:** remove truncation from subtitle for better visibility ([bfd8484](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bfd848450be9febd331087c26f678ea919cc912e))
- **dev:** aligner proxy Vite sur 127.0.0.1 après binding infra ([3a84604](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3a846048e74152890819a6d4c641cf583913f176))
- **docker:** ajouter prisma.config.ts dans l'image multi-stage (runner stage) ([979f499](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/979f4993d37fe2879c667795bdfc6325b6cd31c2))
- **docker:** CMD utilise dist/src/main (rootDir inféré depuis racine par TypeScript) ([0b8c545](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b8c5455490a417e17b5c31ec297504a6732a91e))
- **docker:** npm ci --legacy-peer-deps dans le Dockerfile ([c994f54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c994f5495e958dfdea1e1b1ef49e7b1051cc55b7))
- **docker:** prisma CLI en dependency (requis pour migrate deploy) + health check port 8080 ([b147769](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b1477697bc56829805f730e261fa137e83ebeaa4))
- **docker:** single-stage build avec pnpm prune — corrige .prisma introuvable avec pnpm ([f3f44d9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3f44d992dda36286dab49b7fcc42958857fd00b))
- **docker:** supprimer pnpm prune (brise argon2 natif + dist) ([c7ec251](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c7ec25150f523ff842d795d89523e901577b62ae))
- downgrade Prisma to v6 + fix imports + runtime config ([aad4e6e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/aad4e6ef6604d06c1f94724beb3d8a134281dd74))
- drift routes — sop → sops, support/tickets → support ([59b6afd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/59b6afd19352a86f20f1ffe9590f5e029d7a2b8e))
- E2E testing (Playwright) est un manquant justifie par SWEBOK ([664c990](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/664c990892c3b309b3b266022bb571b6b72cce3c))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([2bcc4fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2bcc4fecd43bd7237583850256268bca4d5b22f2))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([550189d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/550189d1cecce345bad90a035b1f97926513b207))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([0cc5fdb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0cc5fdbc48d031b631e6d3b211857fe87e7ff480))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([b2f2aa8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b2f2aa85a20f288c8196309ced0fddb67e467f60))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([d767e89](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d767e897bd95ebbc4ceaf880bf3b93fcad416c61))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([5194771](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5194771b2f133261c1bbf25e9b3dc37d37316a1c))
- **e2e:** corriger CSP addStyleTag + mock modules/accessible + supprimer waitForLoadState ([66302d9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/66302d9eb9af946a5666f46a3bc18c52c5b3441e))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([6f2be71](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f2be717f2981fcd2c64f05985cf7bb39c192b26))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([4d06987](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4d0698736845a69b65a4a3e77763eb33feed4cb6))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([c928ca5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c928ca54723e1a49ffeaceab8aa02bba69907ebd))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([fa4a2fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fa4a2fd9e4fd75ed3ea69ee7f7659caa81398551))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([c0badcd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c0badcdf1c38a7fe950d32b19b7019f9cf8d41ed))
- **e2e:** corriger ordre routes collections/default + sélecteur h3 visual ([e82e896](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e82e8967665719a5f2a2727941b967b4ed79e9b2))
- **e2e:** corriger violations strict mode Playwright (nom du contact, or().first(), DELETE conditionnel) ([977055d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/977055d4fb2baac374a5e27f01ff91c23d63bc24))
- **e2e:** corriger violations strict mode Playwright (nom du contact, or().first(), DELETE conditionnel) ([de123e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/de123e5ac98d2ddf4608092e3c1adb125baff024))
- **e2e:** corriger violations strict mode Playwright (nom du contact, or().first(), DELETE conditionnel) ([57107d4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/57107d455b1d26362e614cd979331422fe14bd9a))
- **e2e:** corriger violations strict mode Playwright (nom du contact, or().first(), DELETE conditionnel) ([9e053e4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9e053e40174144fd0c8d75962e3785592cd5063f))
- **e2e:** corriger violations strict mode Playwright (nom du contact, or().first(), DELETE conditionnel) ([5397b45](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5397b45a2ba3f5d754dccb5682fb143dec62f76d))
- **e2e:** corriger violations strict mode Playwright + imports inline-textarea ([5a5580a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5a5580a7eeb40b002e1982e4d1d4420e7127f1fd))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([b669ebf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b669ebf356bc97852875866ec22de8fe3494dec0))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([e8bd653](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8bd6533643ec17af703a6e69830423a4de55dd3))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([1dee360](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1dee3605098eb48207901691cb8817f3edf44d72))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([c81ed2e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c81ed2edde857053e7d363f9b13f08d285ed8b64))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([4daebc0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4daebc085b2bbc6e799792638985a928fec9bf7b))
- **e2e:** utiliser vite preview en CI pour éliminer les délais de compilation ([bf59b38](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf59b383bcf9c25612f32fd11c16f0d25beef60c))
- eliminer les cles i18n dynamiques et ajouter les traductions manquantes ([4450295](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4450295dccbe7f2ac73b0bd3a49a26342c513c4a))
- **equipment:** migrer EquipmentStatus vers @/api/generated/enums ([#242](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/242)) ([bf7da8e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf7da8e47ef89612d2970dee2883eb1ea31d0c3a))
- **errors:** afficher le detail backend dans les toasts d'erreur ([#166](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/166)) ([828fbba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/828fbba5acf08f951f9cdc144392888abfedc68a))
- **filters:** supprimer defaultValue non-null sur SOP/Validation/OOS-Alerts + strictPort Vite ([d0febd1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0febd1dc7910221f9745c1ea66e4fe9e3e97485)), closes [#210](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/210) [#213](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/213)
- fonds opaques contenu + retrait SparklesBackground dashboard ([d0dcc8c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0dcc8c5cffaad068a04ecc9a3b47e4d2a9120ed))
- forcer X-Forwarded-Proto https dans nginx proxy ([c87218a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c87218adf591106ef5588f89f687fe7cad4e88e2))
- **format:** ajouter endOfLine: auto dans .prettierrc — aligner avec override ESLint ([e012050](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e0120508cb0a2396d6171bd2ecf34af21ea321d3))
- **format:** corriger formatage Prettier sur 12 fichiers — quality gate CI ([#174](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/174)) ([15bf02c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/15bf02c934804baa8adbacb4d78e8a82badd8a2e)), closes [#171](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/171)
- **format:** corriger formatage Prettier sur 4 fichiers — CI format check ([#204](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/204)) ([106afdb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/106afdbe7bb4cc428b2d7bf14d206e51642d2937))
- **format:** corriger formatage Prettier sur 8 fichiers — quality gate CI ([3d7863f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3d7863f82b7a1dc132b51a04cb6ba9632189634b))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([d4296ce](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d4296ce7527f7c1e62adaeca8261b30c273f0195))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([f86083d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f86083dc8589471f22a909a6d0ca6c39a7b3ebb9))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([6fdc47a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6fdc47a5cd17d8c2bf61f10328f6a5184d0237a8))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([fbd917c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fbd917c05fea23a278edac429345854460c33b68))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([d13ae32](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d13ae32dbeee446a0e62c7abd52409141de562f0))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([b19ef8a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b19ef8ae3608d2a7fb2d86ba4d98c758ffac15b6))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([e3a003a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e3a003a7391e73b6ba11691aef0e89347c73f061))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([3ba9e82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ba9e823bee31d0becce16318ddaa6aa4ad17e08))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([0e6cf1b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0e6cf1b576e7e6162bfd8a4bff4aad7e11acc34b))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([d0e14bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0e14bd5c9773c9b899205157e7fd8c225aa972d))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([6f9721a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f9721a72ad5452f9909c0fdd32252b652e98a7f))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([c33de88](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c33de88948499ad9e89597d4e5b1fcd0743063b1))
- **format:** corriger formatage Prettier sur message-bubble-utils.tsx ([5a8039c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5a8039ca165002c5cd9da40e43df290791fc78f7))
- formater fichiers test mocks (prettier) ([b9ae5fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b9ae5fa302055638c7ff85209d446c7f1b5dafe8))
- formater les fichiers de test (prettier) ([2ad97c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ad97c7c4236d35ec911a22bfa96c374d049d508))
- **format:** reformater imports CASL et array providers OrganizationModule ([ff43148](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ff43148d3c6f138f0e85b281ad526f928f44f788))
- **frontend:** corrections blocantes reviewer — conventions & accessibilité ([2cc8eee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2cc8eeea994b092de1ec7db4b9e05b9c9007a44c))
- **frontend:** corriger 4 violations SonarQube new_violations — closes [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338) ([7618183](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/76181832516ba89c8600a3ed183f64fbde67cee6))
- **frontend:** HEALTHCHECK Dockerfile + aligner CSP index.html ([#31](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/31)) ([#170](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/170)) ([5254c2d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5254c2d40136778ebecdaeee0e311424d4786c59))
- **frontend:** port proxy Vite 8080 -> 8081 (backend NestJS) ([52195ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/52195caebe596d83561318f21a26f7267bd2bcbd))
- **frontend:** react-router, min password 8, Textarea shadcn ([e4d5b44](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e4d5b44d28b12fdfd4ff1272292dc091ca3b240a))
- gradients plus subtils en dark, plus colores en light ([1465567](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/14655675a3d1fa9660ea7235eff3884b1331fea0))
- **guest:** corrections et ameliorations du mode invite ([f96ac05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f96ac05fc6b60f57f2e545781a3ac0101fc98f6e))
- **guest:** debloquer les modules guestAccess:'read' dans les hubs Atlas/Lab ([a5fcb87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5fcb872791705ed7c7a594ecc083564b800857d))
- **guest:** retirer la possibilite de masquer la banniere invite ([9ec5a84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ec5a8409c162bb2d6f92fddd9ea24b1a3c905ed))
- **health:** encoder le mot de passe Redis dans l'URL pour eviter erreur URL parse ([cf596dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cf596dccaaf5708f7c2a2d0c2dcc6f481696aa9e))
- **health:** exempter /health du rate limiting (ThrottlerException) ([3043264](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/30432645d0827e1dad98157e619e38a03f83e882))
- **health:** retourner 503 quand MinIO/Redis indisponibles + patcher CVE PostCSS ([8ad7dc1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8ad7dc189779d43c8ab121ee03ad59d9703a25d1)), closes [#208](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/208) [#190](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/190)
- **health:** utiliser socket/password au lieu d'URL pour le health check Redis ([#182](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/182)) ([270037f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/270037f7ebaaf6e2475a43a9cf696f982ec7d8db))
- **hub:** flèche hover-only + description 2 lignes ([27f1d77](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/27f1d77af9d8eeaf43f0c200e70c347fadf84ac1))
- **hub:** icônes hub sans fond coloré + phylogénie palette émeraude ([c6044ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c6044aba73cdc935b4bbf8f390df41140382d9b5))
- **hub:** svgIcon biotools en kebab-case + suppression orphelin collection.svg ([c135f35](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c135f3569675eb73ea871317bc0f8d0567cb3a53))
- **i18n:** ajouter 6 cles de traduction manquantes ([c27a3ed](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c27a3ed2886429acb2ed6b24c5a26fcc74d76315))
- **i18n:** ajouter clé collections manquante sur la landing + Dependabot weekly ([655f8fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/655f8fa0db1645a1eb0960cf4ee2495c56a726ef)), closes [#277](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/277) [#278](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/278)
- **i18n:** clé collections manquante sur la landing + Dependabot weekly ([ad3037a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ad3037a81350c0c670ee3e7fc361bb0390f2d060))
- **i18n:** corriger descriptions manquantes organization et support ([ebef8de](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ebef8deb7b867e65de4e06f8363317571ebfdd67))
- **i18n:** corriger descriptions manquantes organization et support ([b676788](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b676788f486e62051dfb0ab61ef9250e3cb70f1c))
- **i18n:** formatter les fichiers de traduction (prettier) ([886e88f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/886e88f171d8517f7e572f79f15425215ee39f72))
- **i18n:** formatter les fichiers de traduction (prettier) ([6c2ff02](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6c2ff02db4c170c261d18056daa1d37df1c88dce))
- **i18n:** import useTranslation for improved multilingual support in AuthLayout ([8ea9ca6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8ea9ca660d57cd6a06f225d82bb73fd964bb41fe))
- **i18n:** remove login prompt and add loading message for atlas module in English and French translations ([ce67588](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce67588cbf2bfb7b14d775f2d6f21bd0c46ab706))
- **i18n:** update i18n:extract script to use i18next for correct extraction ([3f9b230](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3f9b230f77468940c10cfddc57c93145641a73a0))
- **i18n:** update translation keys for morphology and gram sections to improve consistency and clarity ([63ead28](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/63ead289df10387850a982d0f049e3e5f711f4c4))
- **i18n:** update translation keys to use 'ui' namespace for consistency across components ([9351a39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9351a39ccd108197482cdc1529ec81fa4ef6a52f))
- **i18n:** update validation messages and ensure consistency in auth translations ([df55c6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df55c6d4a64519ba83da265a7a6921359fd4b5f0))
- **i18n:** update variant naming from 'plasmid' to 'molecule' for consistency across badge and detail components ([79d1b1b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/79d1b1b24d929b74d1189c96d9372c5c973662b2))
- **import:** update SlidePanel import path in module-sidebar component ([74ec968](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/74ec96806d68174dba6f093a3732bdf15c3f3b25))
- **infra:** ajouter REDIS_HOST/PASSWORD aux services backend (prod + staging) ([012373c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/012373cc1d62fca7e27f07359e13d72372890817))
- **infra:** ajouter TOTP_ENCRYPTION_KEY au service staging + healthcheck SonarQube ([b314ff7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b314ff7e365791cd38e2babc05eae0a15224a03c)), closes [#70](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/70)
- **infra:** aligner défauts POSTGRES_USER + sécuriser métriques MinIO — closes [#62](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/62), [#63](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/63) ([df1952f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df1952fbd4c7e9e7ea57d05829144ef16c0d5984))
- **infra:** aligner postgres-backup-s3 sur PostgreSQL 17 ([12b19fc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/12b19fcc4acd2a362171ba51208bbb0f78aabc1b)), closes [#13](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/13)
- **infra:** aligner tag image SonarQube — community au lieu de 2026-lta-community ([16ba665](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/16ba665da2c376e8d2f7183009c973173a627316))
- **infra:** backend-nestjs utilise ols_nestjs (pas ols Spring Boot) ([e488173](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e488173c8ce21232294755fc41d99fb22c8d09e7))
- **infra:** bloquer /metrics + buckets MinIO manquants ([#80](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/80)) ([0563601](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/05636012acae057a817b703733f308204c9bd54e))
- **infra:** corriger healthcheck frontend IPv4 vs IPv6 ([81678b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81678b46a1ebd6999a9c33edee858df99ef28a2b))
- **infra:** corriger healthcheck GlitchTip 6.1+ (endpoint + outil) ([abcd95b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abcd95b97a9451992522d0eb435fdaaded1c9e85))
- **infra:** corriger issues ops — variables .env.example, POSTGRES_DB, stop_grace_period, images épinglées ([6726a4b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6726a4b25cbfde7e1cd9cfe9b74120eb479399d2)), closes [#16](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/16) [#19](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/19) [#26](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/26) [#28](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/28) [#7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/7) [#14](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/14) [#15](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/15) [#29](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/29) [#30](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/30) [#11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/11) [#18](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/18)
- **infra:** corriger tags images invalides + mise à jour versions VPS-4 ([29e3e50](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/29e3e507faae1b91d100df65582e4321558d1bed))
- **infra:** depends_on service_healthy, POSTGRES_DB=ols_nestjs, vars .env.example ([87ff0c0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/87ff0c044dff18f0c696929e3e1c37f5f6d1b66f))
- **infra:** documenter stack monitoring + corriger crash OOM cadvisor ([d221d53](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d221d530b38ecc9fda833e5cac92ab466642554c))
- **infra:** épingler postgres:17.4-alpine (version mineure précise) ([#38](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/38)) ([c1122e7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c1122e7ce31d58694ea66059c1d917d6760fb145)), closes [#28](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/28)
- **infra:** épingler tag SonarQube 26.4.0.121862-community ([bb5b5ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb5b5ecf6937a3fcf4556a94cb0cbea4b3f329e0))
- **infra:** healthcheck 127.0.0.1 (localhost IPv6 fail sur Alpine) ([550faac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/550faac14a27126c1f1ac448ffe08647e71e155e))
- **infra:** limiter JVM SonarQube server — Web+CE 512m, Search 384m ([96cf5dc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96cf5dc20c94d810e851141a349c3cc2ac1c3e30))
- **infra:** lot mineur — healthchecks glitchtip/prometheus/grafana ([#58](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/58)) ([c1e3eda](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c1e3edad580b2ac8aefd27ae2d570b3a0e9758d8))
- **infra:** Makefile mis a jour NestJS — port 8081, npm run start:dev ([98a0a28](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/98a0a28ebabd2575c69f48e27cdf8c7cd0828c24))
- **infra:** mettre a jour MinIO (CVE), fixer tag SonarQube LTA (EBSE 3b) ([322f4ea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/322f4ea2d84d959cc4da02bb822e95d595105b3a))
- **infra:** migrer Dockerfile de npm vers pnpm (OLS-28) ([21932f1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/21932f1eb47153ea94d3fc1773ee9075afc4e029))
- **infra:** minio-init ajoute ols-files, ols-notes, ols-quickshare — closes [#79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/79) ([cbcdfec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cbcdfec191aa10e5de22319a8124cc173c1963d4))
- **infra:** mise a jour majeure versions — PG17, Redis8, GlitchTip v6 (EBSE 3b) ([85e41ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/85e41ab45f45548853980a535cfa98ea6e025cc9))
- **infra:** optimiser PostgreSQL pour SSD + corriger Redis double persistence ([62ec84d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/62ec84d14d095f649e5ef50bcbb4ebf9fd4d46e9))
- **infra:** pinner nginx:1.27-alpine et pnpm@9 dans Dockerfile (OLS-31) ([e8e7e86](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e8e7e860f7438f1e7c9cc0e861d544a787051394))
- **infra:** port frontend 8081 explicite (Caddy tient le 80) ([9bc9577](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9bc95771b23acc0b20591a6432a5e9717d8e394b))
- **infra:** ports loopback, warning MinIO, backup toutes BDD, doc strategie ([e0508ac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e0508acbdd5cfdd5416598a6008e503cc0632d40)), closes [#9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/9) [#10](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/10) [#12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/12) [#17](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/17)
- **infra:** réintégrer SonarQube sur réseau ols (résolution DNS postgres) ([a0503f4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a0503f46a5b7ca8579a5f19934c6465db6db657f))
- **infra:** réintégrer SonarQube sur réseau ols (résolution DNS postgres) ([4912e27](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4912e27c0da2e0b0a7567c566dc7a4039db89276))
- **infra:** remplacer eeshugerman/postgres-backup-s3 par image custom maintenue — closes [#314](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/314) ([a3fa11f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a3fa11f8dae3eb6bf321fad5e5ba96f941cdcc1c))
- **infra:** retirer accès public anonymous sur bucket chat-files ([6091d22](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6091d2260ccee3ef26cbba2c5a7acc0f4a22e055))
- **infra:** retirer accès public anonymous sur bucket chat-files — closes [#69](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/69) ([61256fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/61256fab6afad05acea1d16c58b1224a8e487841))
- **infra:** TOTP_ENCRYPTION_KEY staging + healthcheck SonarQube ([18e2702](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18e2702ebe6dd47cfd85dd13448ab1362826a67b))
- install pino-pretty (dev dep pour transport pino en dev mode) ([3f5495a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3f5495a2931af6c7de93ce15dfd00b22a06e588b))
- **keybindings:** bottom panel Ctrl+G au lieu de Ctrl+backtick ([99b6ca7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/99b6ca709ba79aa8d06bc01288d6f5fb3d4f8a44))
- **keybindings:** changer quickCapture en Alt+N (Ctrl+Shift+N = incognito Chrome) ([df76402](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df76402b45f8263fc6e8b1a800124eac4deffd56))
- **keybindings:** quickCapture fonctionne maintenant (Alt+N) ([4164721](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/41647212f24cbd3d7bcc89f51e7af23514809206))
- **lab:** corriger création premier nœud phylogénie ([1711579](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1711579e2df8b1d3cfc44b5d37476a14ec4f6fd5))
- **lab:** corriger isRoot pendant le chargement des noeuds ([5b2af36](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b2af36398d5188935c44e28629f5c76214e8c8a))
- **landing:** ajustements hero showcase ([fa75ecd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fa75ecd436eda04b6c6dd1ceb39548d41380ce89))
- **landing:** aligner couleur "Ils nous font confiance" sur tagline hero ([d48863d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d48863d08bd71805cffdcb5b14eed3312a0672a4))
- **landing:** contraste boutons IDE/Classique/Mobile en mode clair ([4345466](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/434546638331ef9e506dda0d478522157d34d9d0))
- **landing:** motif mobile + opacité réduite ([495096a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/495096a3e24f08834e6e685d5a1e0fcd03930605))
- **landing:** remettre indicateur actif navbar ([8db1ba3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8db1ba34865ab3165c0eb37195534bed2b60b119))
- **landing:** responsive auto-shrink, pull-to-refresh section 0, animations element-level ([cbe391e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cbe391e7d1e3da959d7cd843f6be8a6273bda633))
- **landing:** responsive mobile et pull-to-refresh ([643daf7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/643daf7a641dc17a0a8f51f845cb892ebb1d6f54))
- **landing:** retirer export StatsSection inutilise (fix build Docker) ([0a8985b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0a8985bc9fbe7abe54d2d3b584102a508253643b))
- **landing:** retirer fond vert icon container mockup lab ([5ac3be5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5ac3be55b76a3b82b5cec9ebd0840ddd398fb99b))
- **landing:** retirer justify-center du showcase ([7242d42](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7242d427449c0fa7cf72b3efbedb6d0f7dcc23bd))
- **landing:** showcase min-h-dvh desktop uniquement (pas mobile) ([03e90f5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/03e90f537931f705a83f027035c2632f5c1477a8))
- **landing:** suppression shadows, hovers varies, pulsation retiree ([df93082](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df93082d622d16ec6a9bb11fca39e856e3637935))
- **landing:** supprimer fond conteneur icon mockup lab ([247cc12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/247cc12bc7e5c1cdcc80f9a7e50e740c5e22d89e))
- **layout:** atlas cards — grid auto-fill au lieu de breakpoints fixes ([#125](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/125)) ([6068771](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6068771e3cdc50308a80b0e5e543677694215a0d))
- **layout:** collectionSlot toujours truthy + casts ToggleGroup superflus ([b17fe00](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b17fe001cadb80fffde0ba8be3281d87c0a9bf42))
- lazy init PLATFORM_CONFIG pour eviter ReferenceError MUNIN_PRIMARY ([c33f5f0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c33f5f09c684e337acd76c0dd93041ccce56676f))
- **legal:** remplacer placeholders [A REMPLIR] dans pages légales ([4fe9f1a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4fe9f1a12475754affabd3ba549cebdbcd95cb76)), closes [OLS-documentation#8](https://forgejo.odinlascience.fr/OLS-documentation/issues/8)
- **lint:** corriger 22 warnings ESLint + format Prettier (CI quality gate) ([cb929fe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cb929feedba04f202ef4a9d0e12595228bae0b60))
- **lint:** corriger avertissements ESLint dans tests et app-panel-bridge ([057cb4f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/057cb4f66291dac4604295bca9ea6609aea3eb9a))
- **lint:** corriger erreurs ESLint (ARGON2_OPTIONS inutilise, unsafe-any prisma-alias) ([768152b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/768152bda8d01b44379edeeddfebb588a578ccf2))
- **lint:** corriger erreurs Prettier phylogenese + tests password avec showToggle ([0b973e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b973e5357f4cdce7dc975f56f8bee990cbfc749))
- **lint:** corriger import/first dans admin-config et user-config (S7763) ([25e9ac4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/25e9ac4a3b5b35bd2218c960d01af443e7927a43))
- **lint:** corriger les erreurs Prettier CI (7 fichiers) ([30c3213](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/30c32134c1cf81c5aa6d40a747fa84ee35323692))
- **lint:** corriger Prettier file-storage.controller.ts (template literal) ([9e962c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9e962c296fc05e059f857fc16c1737c41231bea8))
- **lint:** corriger warnings ESLint — import ordering + unused var ([a7e3700](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7e370031c1587b888f9516118c7fb7911a7fc21))
- **lint:** eslint-disable pour warnings react-hooks v7 introduits par bump [#326](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/326) ([993ae99](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/993ae99b4fa7dccb72a60b50597beb1c8a69a653))
- **lint:** reformater 4 fichiers search — violations prettier/prettier ([8eb45b7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8eb45b7e95f779b3450764280c982d9a3a5f94ec))
- **lint:** supprimer directives eslint-disable obsoletes et import inutilise ([70d01b8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/70d01b8cb2423ecceac12de526d6d8678d4fdbed))
- **lint:** supprimer import PanelNotFound inutilise dans app-panel-bridge ([5badf61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5badf619650b2c07d514a928d373a9c0bf295dc2))
- **lint:** typer @Transform value explicitement — no-unsafe-return ([556e796](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/556e7963544e21c0f3fc462266fa51a6dbfbaa15))
- logger les erreurs API (5xx, reseau, timeout) vers GlitchTip ([4820ed2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4820ed280d01c20daf12f5a9634aa15951cfa422))
- **logger:** corriger warning LegacyRouteConverter sur wildcard nestjs-pino ([#296](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/296)) ([7c9a569](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7c9a5698033248d0aa1848b92cebf3457cc38982))
- **logger:** ne pas envoyer à GlitchTip/Sentry en mode DEV ([8306503](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/830650314721931987ef124e591a8490bb3eda83)), closes [#29](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/29) [#30](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/30) [#31](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/31) [#32](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/32) [#38](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/38)
- **logger:** ne pas envoyer warn/error à GlitchTip en mode DEV ([d8667c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d8667c207527f74df1095e5e05702117c95a8ce2))
- **logging:** migrer Logger NestJS vers PinoLogger + documenter PrismaService — closes [#311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/311), [#310](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/310) ([#323](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/323)) ([b389b8b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b389b8b0f4387e2896122ec705081833a6a5a678))
- logo navigue vers accueil, collapse/expand au hover ([616333e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/616333e25792d93ba070403b5dadcccf3c494306))
- logo seul en sidebar collapsed, cliquable pour expand ([e964bfc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e964bfc0447bd0c9022a849b8129e757cfd141a8))
- **mail:** trier les exports pour satisfaire simple-import-sort ([f702430](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f70243025c95d6ad1cf68bb633950665678fc442))
- masquer AppTopBar en classique desktop + BetaBadge dans sidebar ([3250a82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3250a82b8779034019b2231f3efd68962cdd308d))
- **menu:** aligner style sous-menus sur le menu parent (glass-overlay) ([2de6527](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2de6527d29d7ae993dff84ef24706d6d0d2a6a7c))
- **menu:** delai fermeture sous-menu portal pour transition souris ([2164f92](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2164f924b3b76da01359cb199b7de93c1e428de0))
- **menu:** portal sous-menus vers body pour backdrop-filter identique ([61315d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/61315d6d372df8263c1648f7d474180c6c5c33f6))
- **menu:** revenir a sous-menu inline avec fond opaque bg-card ([e5f749f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e5f749f96f864ded8dd5d6b22293dafb550e7c14))
- **menu:** sous-menu portal avec glass-overlay + hover bridge ([bf28f04](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf28f04b3be672180e13c3ade6586d6af8ba98d4))
- **messaging,notes:** raw SQL colonnes camelCase + tags DTO accepte string|string[] [[#118](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/118),[#119](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/119)] ([f2052fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f2052fde3e88ea8cabe604f780d296220be31215))
- **messaging:** ajouter DenyGuestGuard sur download chat-files + fix lint oos-alert DTOs ([9080b62](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9080b62b4f7c2ffbb8fbe7865848e647e144c666))
- **messaging:** corrections audit pre-release ([afd3b9b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/afd3b9baab21eaf044020f6f6c34ccc7c319590e))
- **messaging:** corriger SQL getUnreadCount — sender_id IS NULL compatible SET NULL ([ee92d9e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ee92d9e0be3032ca38425b079eb4eb28c73172f1))
- **messaging:** sécuriser accès fichiers chat — bucket privé + endpoint authentifié ([11f06aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/11f06aa42834002b8b16668257ad5d1c6a9d5b31))
- **messaging:** valider session DB dans middleware JWT WebSocket — closes [#257](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/257) ([a162300](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a162300451c1424716492756c8524528eda5c97d))
- **messaging:** vérification d'appartenance fichiers chat — closes [#287](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/287) ([45610aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/45610aae2ae27d4d1a51cb02b72a36bf4cd699d8))
- **metrics:** await client.register.metrics() — Promise non résolue causait 500 ([1009d17](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1009d1752ea5ffb522997b8e578cc275aae1a45d))
- **metrics:** corriger enregistrement route Prometheus — retirer slash initial du path ([e234e27](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e234e277bf10980b7d87d886e512d1fee4483d41))
- **metrics:** exposer /metrics via route Fastify directe ([fee5bee](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fee5bee445976b130e7e812b0a7a14681061f3be))
- **metrics:** prettier — reformater main.ts (lignes trop longues) ([d9a4a8f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d9a4a8fc59538d05f914b8ede9af8b2846b9ae58))
- **microplate:** conversion string→number pour champs numériques + gestion erreur sampleType ([a3277bc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a3277bcb220e6419f19ed1859a1084cb4b068cb3))
- **migrations:** aligner noms de colonnes migration sur convention camelCase du schéma ([1a49cbc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a49cbc2cfa3a41d61306eb12aa46b4412729448))
- **misc:** corrections mineures frontend — search null, button nesting, i18n fallbacks, aria ([#223](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/223) [#224](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/224) [#250](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/250)) ([a9849a4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9849a41ca0e8099ce7ff6e46292c51cf46366f3))
- **module-access:** corriger ordre alphabétique HUGIN_LAB_COMMON_KEYS ([46ef659](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/46ef6597920a62c227dae58e80f8234ae212547b))
- **module-access:** deplacer phylogeny et cell-count vers HUGIN_LAB ([abab0bc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abab0bcbb28d2f7bc7dd6faa7dbd122f583fdae0))
- **module-access:** deplacer phylogeny et cell-count vers HUGIN_LAB ([e70e271](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e70e2711e00072979d2e798306ad56389a5eca4a))
- **module-access:** rendre la liste des modules réactive au fetch d'accès ([aa2a7f7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/aa2a7f7bcd07645a0d2cabe38bc7e46ed3120bc7))
- **modules:** aligner moduleKey definitions sur les cles backend ([e7f8cde](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e7f8cde7b3887a67848481bc0debd497b00b8afd))
- **modules:** aligner moduleKey definitions sur les cles backend ([e2ace93](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e2ace93ad326f9aedbe4a642a5cdee667cd5d781))
- **monitoring:** cadvisor — backporter flags disk metrics désactivés depuis main ([c03e522](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c03e52276ede839580f0de9ec9113a34242e7ec8))
- **monitoring:** corrections audit — Prometheus, Alertmanager, alertes ([c745773](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c7457735efe23f7a492be3812986ea435612c16f))
- **monitoring:** corriger format UUID du DSN GlitchTip (avec tirets requis) ([6f839dd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f839dd5ef85a4fbb5860d5e0812ddec46427616))
- **monitoring:** corriger le DSN GlitchTip (ancienne clé invalide → 401) ([a9cebba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9cebba108c34f8e681b06ea4c55e292629c1d41))
- **monitoring:** désactiver BrowserSession — GlitchTip 403 sur /envelope/ ([b32d0a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b32d0a76257d13b9af0294f385b9e5ef5d647c0f))
- **monitoring:** désactiver BrowserTracing — GlitchTip 403 sur transactions /envelope/ ([8102e96](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8102e96a09b7523606b5d4268751cccd023bcaf9))
- **monitoring:** DSN GlitchTip 6.1.6 + nouveau projet (reset DB) ([35838d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/35838d1180efb35f211b7b57a7ef474c96cb587d))
- NestJS containers PORT=8080 + frontend-staging → backend-nestjs-staging ([5d7df6b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d7df6bb6e663505500d555da56b3f26f43a2fe8))
- **nginx:** désactiver le cache navigateur pour index.html ([cb6fd9e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cb6fd9e89b90cc9b246b79afbe42261c496544c9))
- **nginx:** resolver Docker DNS pour eviter cache DNS stale ([a8f8d7f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8f8d7f0088622e76ec18a9eaff05e0f6a5fd758))
- **nginx:** resolver Docker DNS pour eviter cache DNS stale ([bb49cba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bb49cbaa969f1123380d06ccb4d2d27f0eedede7))
- **notes:** tags CSV → string[] dans le mapper (même pattern que notebook) ([17bdb76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17bdb76374f2680bb7ebdfbd353b9c90efcf03ac))
- **notifications:** aligner API avec réponse paginée backend + socket.io nginx ([b04eaa2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b04eaa2ae506d7a700c380edd535ee35f37d1897))
- **notifications:** ne pas appeler l'API notifications pour les invités — closes [#304](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/304) ([#307](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/307)) ([7a8428d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a8428d793eba8389bf628c3fa4f0f7e0e856581))
- **notifications:** Zod validation SSE JSON.parse + retirer baseUrl déprécié TS6 — closes [#305](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/305), closes [#301](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/301) ([40bcaff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/40bcaff51a5a403340a662cd5aba211293f9d186))
- **oos-alert:** DTOs pour investigate et resolve — remplacer inline @Body() types ([fdc3709](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fdc3709f2422e3c245bb314082055c5e8c7dc47b))
- **orm:** ajouter seed dans prisma.config.ts (Prisma v7 ignore package.json) ([96823c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96823c2145600b47f7f73867ce813f530cb741c8))
- **orm:** chemin explicite .js dans prisma-alias (revue PR) ([10077f4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/10077f4a02bd3009f715b2c436c1bb031b42b115))
- **orm:** corriger import @prisma/client dans seed.ts (chemin direct Prisma v7) ([77b7e25](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/77b7e2506c0663d4b71c639fe75cdedeee74c4e6))
- **orm:** migration Prisma v6 -> v7 (driver adapter, nouveau generator) ([b812ba9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b812ba9cccbc68eab68d1a30df89787264bf67b8))
- **orm:** resoudre resolution runtime @prisma/client (Prisma v7) ([199832c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/199832ce23b7eb090b0c76edba38aae45a5be7da))
- passer env vars MINIO a minio-init ([2d97137](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2d97137ecd82a0c043c2fdf93fbe0039507d69cc))
- **perf:** N+1 getUnreadCount — Promise.all pour paralléliser les count queries ([cfa38b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cfa38b44003a31977a5ff53cdaf27dfc5075c954)), closes [#44](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/44)
- **perf:** N+1 getUnreadCount — remplacer par une seule query SQL agrégée ([4adbcc8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4adbcc8aa6c8188dcf25456c53b314dd41f0805b))
- persister les tokens dans localStorage pour survivre au HMR ([b948127](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b948127d5974a03210fb68b5ea9b234b83a35d9c))
- Phase 2.9 — aligner reponses auth sur guide EBSE (OWASP) ([d5a8d87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d5a8d8722d6973326dd1c7afb1af9c03c11e1136))
- Phase AUDIT — aligner 6 drifts sur guide EBSE (partial pass) ([f56e682](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f56e6825e862c3e0361269b73ee37949e11fb3b2))
- **phylogeny:** drawingMode absent du mapper toTreeDto ([680f566](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/680f566df1a877f2d53abaf3745d2fd2811a65f1))
- **preferences:** corriger detection 409 dans saveToServer ([d232f84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d232f8469c9239db984b6ce4a2398c938511d5ba))
- **preferences:** corriger schéma Zod syncOnLogin — closes [#302](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/302) ([#303](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/303)) ([e9f3c6d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e9f3c6d0ec923ef549c49397993f6c21f7b83016))
- prisma generate manquant en CI et Dockerfile ([a9b468e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a9b468e404de179735c3873caee2f2d4d65a3996))
- **profile,support:** implementer API profile + accessibilite support ([9839542](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9839542e113f11f19193d92cf05508d39dcc782d))
- **profile:** ajouter confirmation avant révocation de session ([#245](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/245)) ([993af5c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/993af5c0f7b020cae0e21646f7341d1ccd6c98be))
- **project:** visibilite projets tous membres + guard suppression dernier OWNER ([20e162d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/20e162da2d096cb3a231055c1a713a8d985be3a2))
- **quality:** corriger 18 violations SonarQube it.5 — S3358/S3776/S6582/S7781/S7772/S3863/S1874 ([#343](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/343)) ([60a7d95](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/60a7d956d046b3683010f1e3b443745b5876fd47))
- **quality:** corriger 21 violations SonarQube nouvelles — quality gate frontend ([37915a8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/37915a888a888b20d42ff354378560569013235f))
- **quality:** corriger 3 violations SonarQube dans plate-viewer ([a5caaf3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5caaf38fad591df5c5cfc0223b80663bf3b1590))
- **quality:** corriger 3 violations SonarQube nouvelles (new code gate) ([77f5643](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/77f5643ab6ad113dfaa05f1ae1df397983230192))
- **quality:** corriger 36 violations S7735 conditions négatives ([#341](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/341)) ([965cb8d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/965cb8dca1ddccab1882def48622ac0533e4c58b)), closes [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338) [#339](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/339) [#338](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/338) [#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335) [#339](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/339) [#334](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/334) [#340](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/340)
- **quality:** corriger 7 bugs SonarQube — quality gate violations ([64e61aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/64e61aaa1aa6bee87160011fdb41af624d495673))
- **quality:** corriger async non-Promise, refs Spring Boot et i18n vides ([81880f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81880f6485141a0b2886c34cb62efe023c51c54e))
- **quality:** corriger doublons FastifyReply et S7735 dans les exports CSV ([#351](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/351)) ([07a8d58](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/07a8d58b9d728bc260d24bc9248fed8358d18755)), closes [#347](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/347)
- **quality:** corriger S7735 conditions négatives meeting + storage-location ([e595f72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e595f72dfbfda4c1b379c6d1ee88f19e6dc8e26a))
- **quality:** corriger violations SonarQube — quality gate backend ([#183](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/183)) ([9158b23](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9158b23429e216f1261b40708c11abdc6d0d410c))
- **quality:** corriger violations SonarQube — quality gate backend ([#185](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/185)) ([5b573bb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b573bbe5a4f99b2a06a9c43de79b55cda6c677f))
- **quality:** corriger violations SonarQube — quality gate frontend ([91a47a2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/91a47a2d562abf8850a19ad0655c61f62b471f5a))
- **quality:** corriger violations SonarQube — quality gate frontend ([d02cd61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d02cd6151d25de79a1ae6d8a2feee233253bc9d3))
- **quality:** corriger violations SonarQube — quality gate frontend ([#203](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/203)) ([72552c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/72552c7fa840e280e36ea59cc3edace4f0bc8aee))
- **quality:** corriger violations SonarQube — quality gate frontend ([#205](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/205)) ([8d355d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8d355d67bbe4eeae3ab0c80cf685ac49bde6a962))
- **quality:** corriger violations SonarQube (FormEvent deprecated, props readonly) ([95c5784](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/95c57842e1a2cf2606703f57c5831cdebb4d5d68))
- **quality:** corriger violations SonarQube backend — complexite, imports, deprecated ([b29d4b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b29d4b12edee01cf23b5e8cbc1644569a8693435))
- **quality:** corriger violations SonarQube CODE_SMELL bloquant quality gate ([410106b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/410106b8429f2daff2d7afdb43ccc5ad2da44b44))
- **quality:** corriger violations SonarQube new code — crypto, ternaires, conditions ([76b742a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/76b742a5836ec83fdcf2c60686b8e140a1942545))
- **quality:** corriger violations SonarQube new code — ternaires imbriques, composants ([927bf7b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/927bf7b2d30774707e13066112982f38d6609033))
- **quality:** corriger violations SonarQube nouvelles (tree-viewer + new-call-dialog) ([c013620](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c0136206b43befd29521fd30b47bf69aa2457ba2))
- **quality:** corriger violations SonarQube nouvelles + handler chunk-load GlitchTip ([db70e98](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/db70e984685dcf859e2cc06ae4824b74bd6f1121))
- **quality:** corriger violations SonarQube restantes — quality gate frontend ([90c7d98](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/90c7d9840879cd27481f4845c7d64e1e636004a3))
- **quality:** corriger violations SonarQube restantes sur staging ([#108](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/108)) ([fcc8ce2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fcc8ce283da630434bc001aba36d268f9bea575d))
- **quality:** corriger violations SonarQube S3358/S7773 dans les services ([#337](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/337)) ([6eea3bd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6eea3bdc8998b3a724c47309f66e6dcd8f6ce90f)), closes [#324](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/324) [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) [#324](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/324) [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) [#327](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/327)
- **quality:** marquer props DeletedMessage en Readonly (SonarQube) ([f6c0d43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f6c0d43b0bdf04b173258dbecdff4bc6346d923c))
- **quality:** réduire complexité cognitive S3776 updateExperiment — closes [#346](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/346) ([#346](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/346)) ([73162bc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/73162bceddac7379259556894fd6de3457be134d))
- **quality:** remplacer double negation !! par Boolean() (OLS-165) ([3e6c34e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3e6c34e5799a64f6ea99823719bff25fbde01084))
- **quality:** S3358 ternaires imbriqués — 11 fichiers frontend ([6d15cf6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6d15cf618d983dda9bd1ae74137630d3b053100a)), closes [#335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/335)
- **quality:** supprimer variable emptyDescription inutilisée et corriger tri imports ([96414af](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96414afbe5f5678b91f760e12c9ed219a3688bc5))
- **quality:** trier les exports dans api/endpoints/index.ts (ESLint simple-import-sort) ([dc9bfe0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dc9bfe098050209e103c8c90d53a51933679e86d))
- **quality:** trier les imports collection-header + inline-textarea (simple-import-sort) ([d5b0b03](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d5b0b035be565bd1f8be7a40feaaa9f630fc0e0c))
- **quickshare:** ne pas exposer ownerName publiquement + validation taille fichier ([685005d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/685005dded75086583d42f09af667f2a1d7c7c0f)), closes [#244](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/244) [#247](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/247)
- **quickshare:** reduire complexite cognitive de parseMultipartFileShare (17→11) ([#152](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/152)) ([11d1a79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/11d1a798a7c8a1010436570de168c2f1b2de6137))
- Redis dedie pour GlitchTip (evite les problemes d'URL encoding) ([1518861](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/151886196c61fe40f3892daf08eac8fec8ca3442))
- **release:** drop nextRelease.notes from commit message — E2BIG on first run ([f6ae15c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f6ae15c4560c1504dfcb26bd41983c087e6d4522))
- remettre delayDuration au default Radix (700ms) + nettoyer docs ([a59f107](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a59f107053d43cc56ccd68a1cb4581a536c0f3c7))
- remettre max-lines au defaut ESLint (300) au lieu de 400 invente ([26654b7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/26654b7d70055b928f3ed0f8a8d6bd1f268521b0))
- remove unused t variable in NotifCategory ([04cd6c5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/04cd6c525cf6bd9e9d339723f996eb6cda28868a))
- remplacer boutons primary hardcodes par composant Button ([ece2d22](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ece2d228115337513a6fe1fcb9f120d1809ae70c))
- remplacer texte OLS par logo dans la classic sidebar ([c2ccea0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c2ccea0367f253ee4b7f8d0a570a4f192ca669e5))
- **reservation:** ajouter DELETE /reservations/batch — endpoint manquant causant 400 ([7abf3bb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7abf3bb036419483552e7860237cf0cfe12a3c3c)), closes [#122](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/122)
- **reservation:** corriger panel form/detail qui apparait en overlay au lieu de la sidebar ([642c827](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/642c82720560f73bd49be36c0fd98c0ab0d7c991))
- resolve User naming conflict with lucide-react ([ab37ae9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ab37ae9b4f366ff291fd6b0143dc8e0df44697ea))
- retirer bouton expand en double dans le footer de la sidebar ([8745f4b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8745f4b79d56c96f0cdb30d7389ef8f009365909))
- retirer frame-ancestors du meta CSP (ignore par les navigateurs) ([7cdcef8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7cdcef8057dc50d21b05d9e02c2e145eaa2fac5d))
- retirer jugement invente (Kubernetes overkill) du SWEBOK alignment ([515edea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/515edea44a0e624f1e1695b430f474c781f6aea7))
- retirer regle PR < 1000 lignes inventee (aucune source) ([48ba692](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/48ba692978323ac901a3ec3d351ec7b272f9d4ca))
- retirer seuil coverage invente (75%) — aucune doc officielle ne recommande un chiffre ([4ceaa25](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4ceaa250d45ac3897358ed3c127363f7bf2c012c))
- retirer timeouts Vitest inventes (testTimeout, hookTimeout, teardownTimeout) ([6f0ab5c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f0ab5c4c3d4ef63edaff1b2cae9d03503d90779))
- **schema,api:** schéma Prisma F12/F13/F14 + Content-Disposition + statusText ([#367](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/367)) ([eabef8e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eabef8eac5dc280ab00f453dc0436727e6fa2e3a)), closes [#365](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/365)
- **schema:** corriger types BD critiques — Float→Decimal, TEXT→BigInt[], CASCADE→SetNull ([1e83ca3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1e83ca364c695a436f3c973e6a9305957e220b62)), closes [#105](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/105) [#106](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/106) [#107](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/107) [#105](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/105) [#106](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/106) [#107](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/107)
- **search:** ajouter endpoints GET /search sur signets, support, organizations ([#308](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/308)) ([ef62891](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ef62891e01f0e39177a646c9d60aecbfd0aad0ee))
- **secu,ux:** filtrer messages erreur 401/403/404, masquer boutons attachement ([29b0d88](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/29b0d888a5614c1458b9b1b625f93987182b8825)), closes [#59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/59) [#60](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/60)
- **secu:** 50MB upload limit, email dans PublicUserDto, search/list retournent PublicUserDto ([4f7aed6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4f7aed6a9784bbc28e6423481617dacc9b86ca13))
- **secu:** aligner use-api-error sur status === 400 (cohérence PR [#67](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/67)) ([263882f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/263882f85e32f93c686a6cbbbcec0886b39a495d))
- **secu:** limite upload 10MB, validation MIME, profil public /users/:id ([bd6f694](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd6f69485ad6fa2d8d6049ec01f1dddea0a722dc)), closes [#41](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/41) [#40](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/40) [#43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/43)
- **secu:** prettier + require-await lint errors in main.ts and messaging.service.ts ([684e93e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/684e93eaf5c60ca064a8ed6ac3af87eb5378bb21))
- **security:** corriger 6 vulnerabilites critiques audit 2026-04-24 (OLS-156/157/158/159/160/162) ([0702b03](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0702b03c9e49f8ec857ff94f1dfb4f7fd1e3265f))
- **security:** corriger BOLA organisations + auto-approbation + mass assignment ([#184](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/184)) ([0676323](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/06763232407ee4749265c15682a1aa5708dd9b77)), closes [156/#157](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/157) [#159](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/159) [#158](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/158)
- **security:** corriger tiers throttling manquants, TOTP key obligatoire, rôle SUPPORT inexistant ([469406b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/469406b691f0513896511a5a6fb2db27eb278429)), closes [#271](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/271) [#272](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/272) [#273](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/273)
- **security:** DenyGuestGuard manquant + shareCode overflow + BigInt serialization ([865c508](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/865c508404fbf0cc4e6f9a422fd3c697cb8b6da3)), closes [#194](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/194) [#195](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/195) [#196](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/196) [#197](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/197) [#198](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/198) [#199](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/199) [#200](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/200) [#201](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/201) [#202](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/202) [#203](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/203) [#203](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/203) [#205](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/205) [#206](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/206) [#207](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/207)
- **security:** lot MAJEUR audit 2026-04-24 — SVG XSS, QuickShare validation, role exposure, ESLint (OLS-163/164) ([86a83e4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/86a83e42d363838e2e40636bec5c4d020d68d2cd))
- **security:** sanitisation XSS, OAuth2 dégradation gracieuse, strictPropertyInit, Dependabot weekly ([83f9f11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/83f9f116c4714c9524265af4303791ec61c8533a)), closes [#274](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/274) [#275](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/275) [#278](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/278)
- **security:** timing-safe Swagger + decodeURIComponent JWT cookie + DenyGuestGuard /ai/correct ([#366](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/366)) ([d819e5c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d819e5c3fc86eeef4e8da3982fd6902eb105749f)), closes [#363](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/363) [#361](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/361) [#362](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/362)
- **security:** VideoCallGateway valide la session DB au handshake WS (OWASP A07) [#188](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/188) ([d18b2d7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d18b2d7835b4e953368e675eb3e01fb2c588235a))
- **security:** XSS sanitisation, OAuth2 dégradation gracieuse, strictPropertyInit, Dependabot weekly ([ce9db5f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce9db5f2f238fa23e79883b1912e5bb1bc208172))
- **secu:** specifier authTagLength GCM + fix ownership runner SCA ([80ac50b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/80ac50bf301811a33836e698b86cdc9dddc2d4bd))
- **secu:** supprimer fallback JWT, valider TOTP_KEY, gater Swagger prod, HttpExceptions auth ([c3a8d88](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3a8d88f941100f9bcf83719575762cb0f5063c4)), closes [#42](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/42) [#38](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/38) [#36](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/36) [#37](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/37)
- **secu:** vider cache React Query au logout, XSS pdfUrl, filtrer messages 5xx ([59a8153](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/59a81538b7486a533cc6e9503506778c82d672ce)), closes [#56](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/56) [#59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/59) [#55](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/55)
- **seed:** corriger BudgetExpense manquant champ description (NOT NULL) ([0f7be66](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0f7be66947075299430b9aff8039509c49f6ce35))
- **seed:** mode dev ne seed plus les comptes prod ([b288dbe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b288dbeb2dfef58c477874d8835500b6fc6df085))
- **seed:** mots de passe dev >= 8 chars (validation DTO) ([35d5817](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/35d5817f31579d00872c179c08a06a782d8a43f9))
- **seed:** mots de passe dev visibles + upsert idempotent ([abe9524](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abe952493e1b834dd290d36e1ac077c288154d5f))
- **seed:** supporter un mot de passe par utilisateur dans SEED_PROD_USERS ([1aef46f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1aef46fe70732242b44933010e020c589b9b8d7a))
- **sentry:** ajouter hooks React 19 sur createRoot ([cce63e6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cce63e60c0b3922039d24482579d10e1e0b9ba47))
- séparateurs filtres sidebar + trad manquante common.favorites ([4387e74](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4387e74214920acd5fc53481e18689967e665aa4))
- separer incident detection (outil Sentry) de post-mortem (processus) ([e0b6887](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e0b6887ea772a8b063f62ea46a135f93dd9afa9b))
- **settings:** notifications granulaires par type + fix scroll TOC ([90ca57d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/90ca57dec15a16fe88a804a4ef78eab5deb90b24))
- **shared:** débloquer quality gate SonarQube + gardes runtime items.filter ([#333](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/333)) ([9222053](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/922205375697652b2c2bc63401661a5557fcb03d)), closes [#328](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/328) [#329](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/329) [#330](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/330) [#332](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/332)
- **shell:** correctifs UI multiples — color picker, menu bar, sidebars, erreurs ([967259b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/967259b67e21f80ae2bcbd4a7e2fbe23e733d148))
- **shell:** corriger scroll, hooks, duplication panels et remontage modules ([74906c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/74906c460766846c0d55aaafb52cd1c487aca1c9))
- **sidebar:** reduire opacite scroll shadow (0.35 -> 0.15) ([4a56b28](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4a56b2837826f269542699208ce62f34f59b8870))
- **sidebar:** scroll fade avec mask-image (theme-agnostic) ([2d58fe6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2d58fe680545a93d9e1fce33e3e5cae9b27f1442))
- **sidebar:** scroll indicators avec inset box-shadow visible ([8a81d85](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8a81d855a2431bb1033f9517c6dc84197001095c))
- simplifier header sidebar (logo expanded, expand btn collapsed) ([a5345d5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a5345d5f5bc504db5168556da93d57b7d502798a))
- simplifier infrastructure.md, corriger liens, retirer SlidePanel deprecated ([6589e39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6589e39929ec3f07f28b22a861d3f018b1dad16e))
- **sonar:** ajouter readonly sur les props d interfaces React (S2814) ([ba48eb3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ba48eb30db4c68f9c0895a0ea2730d9a73d01e0b))
- **sonar:** corriger 10 violations SonarQube module mail ([6f2fbf4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6f2fbf478c43c680e5d874ae0a26fe66993818d9))
- **sonar:** corriger 11 violations SonarQube new code — quality gate ERROR ([47e9726](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/47e97266cb350663aa99f7f6e04a7ca741462559))
- **sonar:** corriger 3 violations restantes — NOSONAR patterns ARIA + focusability ([2a010db](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2a010dbe47dd6671aa47ae3b454610c3cd4ef39b))
- **sonar:** corriger 34+ violations SonarQube frontend — quality gate ([#171](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/171)) ([0c32939](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0c3293971dbc1695de5a834a3afa9dfecdaa5ec1))
- **sonar:** corriger 50 violations SonarQube (quality gate ERROR) ([a1d7555](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a1d7555f7d2a1e5274a11ed1b68ef7f99b10d192))
- **sonar:** corriger erreurs TypeScript post-fix SonarQube ([bd39548](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd395488253586a65ed7f56209ea2d579187f42f))
- **sonar:** corriger les 10 violations SonarQube new code period backend ([50250a5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/50250a52bc3be82a3ab7e0eb4b00ff1d4a8fd274))
- **sonar:** corriger les violations SonarQube frontend ([#163](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/163)) ([5b1cdcc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b1cdcc39e157255d643337cb9ef0f16a773cbe0))
- **sonar:** corriger violations CRITICAL (complexite cognitive + fonctions imbriquees) ([7e0a8cd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7e0a8cd6888a9cadd9c9f92ac535005596bc2d34))
- **sonar:** corriger violations MAJOR (ternaires imbriques + accessibilite) ([2604077](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2604077247ba2fe69e216a797b4038c6b811bca9))
- **sonar:** corriger violations new_code SonarQube quality gate ([9404bd4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9404bd45cc66e6acca20a6b7c3eaa1c485ddf8d5))
- **sonar:** corriger violations S1874 et S6478 SonarQube ([3fd90d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3fd90d14d3c68c0a2843d61c79e59f9523b5d73c))
- **sonar:** corriger violations SonarQube — props read-only, FormEvent, couverture TSX ([62a88cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/62a88cfa34c99bcbc25f8cecafc72314cc64b580))
- **sonar:** props Readonly + stringify guard comparison-panel-utils ([f0143c4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f0143c44f571f620c5e7b9ace0edc1e0b8ac9980))
- **sonarqube:** aligner Xms=Xmx pour stopper la crash loop ES ([b494770](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b494770d160a2ffe52791a1e5b567314e0561fe3))
- **sop:** corriger appel updateStatus dans le test (DTO au lieu de string) ([df36345](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df363456a6d2ec1911e7944343e2c63a75fb6b73))
- **sop:** corriger updateStatus test — APPROVED n'existe pas (enum DRAFT/ACTIVE/ARCHIVED) ([fe152fb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fe152fbf2dd288e7bb96f3a0e0fb5d4af2d1ab79))
- **storage:** remplacer champ texte parentLocationId par Select + refactor microplate lint ([d6d4e64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d6d4e64a89f1f6df33363b52a8016f3c366b80c1))
- **storage:** valider parentLocationId avant création pour éviter 500 FK violation ([4c53114](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4c531140756324b7e7fef533d5eceeb4cefc3fbe))
- **style:** corriger formatage Prettier — ticket-editor et locales i18n ([4879e13](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4879e13903e4349a6617a7a648bc9ae69a429c41))
- **style:** corriger formatage Prettier dans router/index.tsx ([987749d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/987749da6934c0458e78e8140d2b16fad54a755e))
- **styles:** update destructive color variable for improved visibility ([5f1fe36](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5f1fe366c0a96da6d19c72a483c2b73d86fec34b))
- **supplier:** corriger formatage Prettier supplier.controller.ts ([806943a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/806943a9b3d24ec369caa1a10d79e7413273dd72))
- suppression des variables/imports inutilises dans les tests (TS6133) ([7d0af49](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7d0af494791ad5c0e94e0a2f76deaef1e550a6e9))
- supprimer double scrollbar sur dashboard ([21cdbb4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/21cdbb40f55487aa5d2789ac7c76044c7f25b7b8))
- supprimer import duplique APP_VERSION dans beta-conditions-page ([72a9f73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/72a9f735338695b01a909774501dde37b2ea2e3c))
- **swagger:** ajouter return manquant apres 401 credentials incorrects ([f7bcec4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7bcec42153db241db4cb9ce93c15565b721ee60))
- **test:** adapter notification.service.spec aux resultats pagines ([abd7bd1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abd7bd1906033e9c579614706c42d8cdb7ec228b))
- **test:** ajouter AppAbilityFactory aux providers du test OrganizationController ([#154](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/154)) ([0739cdd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0739cdd878df77a38b74928af9f834edb46c60c7)), closes [#153](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/153)
- **test:** ajouter moduleNameMapper Jest pour alias @prisma/client (Prisma v7) ([f734702](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7347024ca5e4337e6f2dba0efc479ffc1688f06))
- **test:** corriger formatage Prettier dans les specs mycologie et progress ([31da58e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/31da58e787aa8098cf23014dbd08d429668c96d6))
- **test:** corriger types User dans tous les tests (USER→STUDENT, retirer mustChangePassword) ([143097f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/143097fb70a184a6ac10434891402c3217799888))
- **tests:** bloquer les vrais appels reseau dans les tests ([5cf5b54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5cf5b54ae4f83fd20640b155581086d8eb1e36e2))
- **tests:** corriger 132 tests + optimiser vitest + self-hosted runner ([436e915](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/436e915b846c4dff7dd4c09ed611cbd7f89f1720))
- **tests:** corriger 15 tests avec vi.hoisted() capture pattern ([8afdd2e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8afdd2e7ea67ef3d86c4b7fcbabb7cd6e554997a))
- **tests:** corriger 5 tests + fail-fast false dans CI ([1a823fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a823fd026e24579cfc6128a5c13da57f805dd36))
- **tests:** corriger erreur TS unused vars dans theme-store.test ([3cc83a6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3cc83a6e7bde5ff9ad56fcafc29335665075d767))
- **tests:** corriger les tests apres refactor sidebar ([7b91dab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7b91dabf2c2cfd3ece869404d688518fbfd2c0d3))
- **tests:** corriger theme-store et clipboard pour happy-dom ([75fad67](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/75fad67f9de7e28e9084547beef6a5ec77e43069))
- **tests:** migrer 11 fichiers de tests vers panel-registry-store ([9a68c85](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9a68c851d6ae4fedf7043864a4cc35a76a23878d))
- **tests:** mock axios sans importOriginal (evite le chargement du vrai module) ([2a6ed64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2a6ed64b435d67f76185ae7778a1458975ce38e6))
- **tests:** mock fetch-event-source globalement (cause du hang worker) ([09f8a3e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/09f8a3e340082a3c0799815208c24145d2515e6a))
- **tests:** mock global @/api/axios pour empecher les appels reels ([3f85516](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3f85516f9d9168e78abf69656922dbdbe2c9413e))
- **tests:** modules-section mock lucide-react + timeout 8min ([7026880](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/702688094c33828ba3ad0823d6518fbde993517b))
- **tests:** pool threads + fix coverage thresholds vitest 4 ([ed1b577](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ed1b57726c39b6a9f4b4385e728b1d0ce6092160))
- **tests:** supprimer \_originalFetch unused ([6e1a288](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e1a2880663bacb20725a9bfc2887d278291bee9))
- **test:** synchroniser les tests avec les nouvelles signatures (void + BigInt→Number) ([abe6803](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/abe6803b3c61b3facc994ab345ff0b695b65a379))
- themes clairs identiques en prod (specificite CSS) ([205cf8a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/205cf8a326a769a7f20d2cfb98fcd4b45671dd64))
- **throttle:** corriger buckets search/auth/sensitive-hour + prettier video-call ([32b54e6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/32b54e6ab6f3c778d23d65f1dc59807afe943b68)), closes [#192](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/192)
- throttler — ne définir que standard en global, éviter 429 sur endpoints légitimes ([496d42a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/496d42a8ad610a782b2b01bb8c7252131599a5a5))
- throttler — ne définir que standard en global, éviter 429 sur endpoints légitimes ([d45a01f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d45a01fd2801973d2739cc461f374618a7d24d76))
- **throttle:** séparer tier auth-refresh (30/min) de login/register (10/min) ([87c8d06](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/87c8d065a29d397aeaafabe6633a7521ee839cc5))
- toggle admin visible en classic mode via overflow menu ([84668a2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/84668a2f6fda26f1ea68dfd088693c7807e37fae))
- tooltip emplacement — wrapper span pour forwardRef ([c6a3906](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c6a39068c159b9ec4f501e3786121be58ca9ce53))
- **ts:** moduleResolution node → node10 (alias non-déprécié TS5+) ([d7ca492](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d7ca492ce78ac9967f3e962ac6e6a6d1a1bd0c2a)), closes [#279](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/279)
- **types:** ajouter MESSAGE_RECEIVED et MENTION_RECEIVED a NotificationDTO ([b17df35](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b17df35f1c4d5e5129f29510755ad2b00943165a))
- **types:** rendre refetchAsync async pour satisfaire useRetryFeedback ([3775970](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3775970514b2b904275ff89de00a3e50354298af))
- **ui,shared:** props readonly + assertions + getValue string — MINEUR lot ([e1162a4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1162a41af034144198befb80bbd2c6b722ca3dc)), closes [#332](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/332)
- **ui:** agrandir la zone de hit des resize handles ([050c299](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/050c299cab7efecc498c07c4b5bc213c627bf8d3))
- **ui:** Array.isArray guard sur useSelection dans use-collection-filters — closes [#311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/311) ([#312](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/312)) ([ac0f922](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ac0f9223308b2ed65a022e89e6e1fc18e1a16479))
- **ui:** guard Array.isArray collection-filters + getInitials undefined — closes [#308](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/308), [#309](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/309) ([#310](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/310)) ([3432c6e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3432c6ebb040abc0bd9c97652197d26c8f48f6c9))
- **ui:** PageLoader WaveLoader + corriger violation SonarQube ([#345](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/345)) ([a8a66ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8a66ec9597f0052b711c903215fe0561eecc932))
- **ui:** remplacer SlidePanel par Dialog modale en mode classique ([#292](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/292)) ([d7c8d9f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d7c8d9f85df1c66816aaffbf5556ec253fd197c3))
- **ui:** supprimer import Textarea dupliqué dans inline-textarea ([7c7853f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7c7853ff7f3fea6abb5a56b72aaf16bcb5d2704d))
- update accented UI description for clarity in English and French locales ([ba3b67c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ba3b67cf282081da9355fa9b689583f25d63505a))
- update password minimum length to 4 characters in login and register schemas ([824f2ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/824f2ca2ba047cb03ade332fd8284c15df296d74))
- update sidebar background color for improved visibility ([10623ac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/10623acd99a47cb08ec26085f2ab7e553ac746fb))
- use User type from store instead of inline type ([fbdb3c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fbdb3c2d04af61fdf272105e935efe1955bcb978))
- **ux,errors:** réunion type=time + détail erreur API + force mot de passe ([39eb673](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/39eb6734d08e0192a1d1ca9b6d392ff41042045b)), closes [#136](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/136) [128/#131](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/131) [#130](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/130)
- **ux,reliability:** useLabels tolere 404/400 + i18n validation fournisseur ([e89a253](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e89a25337010a9754737bd2c18dd9cb948bbaa90)), closes [#135](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/135) [#134](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/134)
- **ux:** champs heure réunion type=time, min-height textarea avec IA [[#136](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/136),[#133](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/133)] ([335d4a0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/335d4a0ab8abeaf0f02d27be48d68534b06924f8))
- **ux:** corriger double toast et extraction détail erreur API ([ba903b2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ba903b23688f1c2e4782c97365b412ba4f507b43)), closes [#129](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/129)
- **video-call:** corriger erreurs console + nouvel appel depuis module vidéo ([#298](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/298)) ([9c5bba2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9c5bba2ff72f6096dc42d1f197bfe12d69ea7e65))
- **video-call:** état des rooms migré vers Redis ([eea411b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eea411bd6c7ec4376f22866ead02da64360d11fc))
- **video-call:** migrer l'état des rooms vers Redis — suppression Map in-process ([9f55b8a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9f55b8ae582a9b27b4aa8dae28233c79dc0a8880)), closes [#276](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/276)
- **wcag:** corriger 5 issues WCAG 2.2/4.1 accessibilite ([#240](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/240) [#241](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/241) [#243](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/243) [#246](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/246) [#248](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/248)) ([821edaf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/821edaf81a6b160c8da1e0590609db0cdbac8fa6))
- **web:** install streamdown dep + mirror paved-road markdown-renderer fixes ([2551667](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2551667788e4b13ff54503e2ca03892006f4f6b2))

### Features

- 3 nouveaux thèmes + gradients vivid colorés + fix contraste ([a22e649](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a22e6494c0d09f73cf141924453dadd30e3905c3)), closes [#4a7c59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/4a7c59) [#8e4585](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/8e4585) [#c2b280](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/c2b280) [#b45309](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/b45309) [#a84d08](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/a84d08)
- **a11y:** WCAG 2.2 AA — mega-menu clavier, tooltip focus, Textarea shadcn, AlertDialog (OLS-177) ([b2c4426](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b2c44263a10b1f69d74ff82e86bd299db2cb51e6))
- add accented UI option and update related styles for improved theming ([2695732](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/269573202473d6c0b380043402d807014fdd2bc1))
- add activity bar position customization and related UI updates ([324f7a9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/324f7a9d26a2712d12e845049b62edba9c4a14e3))
- add Atlas module creation guide with structure, steps, and integration checklist ([c815df8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c815df8d132a440b8da9a0d205f72b9c87d2d4d1))
- Add Aurora and Dot backgrounds with particle effects ([4ba91ac](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4ba91ac75749ae3242325d415c4bbe82ef146539))
- add AuthInputField and ErrorShell components; refactor login and register pages to use new input field ([ed815af](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ed815af97e20649d47aadc02e0369e1d659b1eb1))
- add bottom panel alignment options and UI updates for panel positioning ([ff77b82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ff77b82a37ea9b44c3668c34e4d658d0173ea5c1))
- add brand-title utility for consistent text styling across login, register, and home pages ([c6f6c02](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c6f6c02d5e394c94b695c4842dac53dfe0c5ba25))
- add breadcrumbs navigation component and related settings ([2c15799](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2c15799807fda15002b0f2b54111b01aec8005a9))
- add compact filter bar with status pills to admin support page ([36430d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/36430d61ebcb979b8e3c969e890c178116cfca0b))
- add comparison panel and toast components ([80e6175](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/80e6175ee081aba4b899c34eea52333aafd48ac2))
- add contacts module with CRUD functionality ([c794d59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c794d59ceac9d4acce3588c073c2d39730b3bb64))
- add customizable activity bar with navigation and panel items ([49c9c39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/49c9c3996dbc3f15cc80b72f78bfe57e912d8bb8))
- add DetailCodeList component and update related functionality for bacterium and fungus details ([24abfbf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/24abfbf3bf3a25f26233e38d78b2db7578a4952e))
- add ElegantBackground and SubtleBackground components with gradient styles ([aed6aa9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/aed6aa98f9919fcb755e812a316d2655fa6da609))
- add exceptions section to Atlas module creation guide for specific modules ([5ce75e6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5ce75e6c1e533be85d4768d5989f648d964fa7c2))
- add FeatureCard component and update module icon handling in Bacteriology and Mycology pages ([3ad2463](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ad246307d804ec4f2909c2f318a74ae3bf4e25c))
- add focus mode functionality with toggle and indicator ([7b55619](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7b556198e7293e68218aa07170ab248401c4abfa))
- add foundational design rules for project consistency ([f7e1674](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7e1674e62a5be8abb43dc7500efa8c77c772a18))
- Add guest login functionality and update translations ([59e8818](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/59e8818896795f1741c4c7cbda6e5196fa48dfc8))
- Add HomePage and TopControls components; update routing and translations ([97b8659](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97b8659ee3318de6748a8e74fb0148d6e953d4c4))
- add landing page and app top bar, enhance dashboard widgets ([0fd5117](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0fd5117109d9a7d7af5541f1d3e3281cc41fa987))
- add missing icons and improve fallback logic in module icon mapping ([1a76951](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a7695140c2b9c2d45ce1dc9a9bcfd3211148658))
- add module registry system with ModuleDefinition contract ([dd8ca55](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dd8ca55110a24d487522f34378b459ec995a364c))
- add modules API and hooks for fetching module data ([3b0840c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b0840c724f31a10c3b669f0f6da5e40e6d13493))
- add ModuleToolbar component for shell-level contextual actions and integrate with AppShell ([24642ab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/24642ab74cc9d8788df55ac489f9d4fd06b3c7d5))
- add Notes panel and integrate with Activity Bar and Command Palette ([b1a1a80](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b1a1a80169e2796b2814ad1fb95d7d6cd7a00732))
- add notifications feature with bell and list components ([787cbae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/787cbaeaf58a7d3d53086ac7b279cd99c76c230f))
- add PlatformMegaMenu component for module navigation ([7bd6e12](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7bd6e12878e30c9f0bbb1050241b196943fff78b))
- add Profile and Settings pages with localization support ([430f98b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/430f98b56609b900affec2d196a4a29dd4db4c4b))
- add SelectionCheckbox component and integrate translations for common terms ([377bd63](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/377bd63aeabbe81d91a6af94959ba327b6bae4f6))
- add SettingsQuickMenu component to Activity Bar for enhanced settings management ([6435895](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6435895828be4c00f581531bacd0e0f32cc1e7c5))
- add skipAuthRedirect option to Axios requests for auth endpoints ([b258de4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b258de4025ff9a9f2444765bd9e85b9f2e4c35a0))
- add split view options to menu and context menu for enhanced tab management ([97fbc33](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/97fbc33b1de0602a6adbcc5355d994af81f46348))
- add Spotlight and FlipWords components, enhance login and register pages with animations ([ec75dc0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ec75dc00b8022c7682032a3eb2cdebe6da954e78))
- add testing setup with Vitest and Testing Library ([5c877e5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5c877e5e49a1a4d3b8fee987bce94ca9eb0a1fa2))
- add translation support to FilterControl component ([ae7ea52](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ae7ea521fe501946e9070ab5a4693e0c3a7fe892))
- add unread notifications indicator to StatusBar and update localization strings ([e1edfcb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e1edfcbd3e0424adafa04625bcbf23cab9aab1d4))
- add workspace page with empty state and navigation actions ([737e622](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/737e622f30581a0843b31ccb4ae514807c00f806))
- add workspace profiles feature with save and restore capabilities ([1acba46](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1acba46c4514178a97899f3a9057a726ff0b56b1))
- **agdr:** first AgDR-LOCAL — User.role academic enum (AgDR-LOCAL-0001) ([8550b08](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8550b08a3f8be20a0c02aeb0b1b467b823b0a890))
- **ai:** endpoint POST /ai/correct — correction orthographique via LanguageTool ([9283116](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9283116899604eadc2fea80c1155c79c1ac49269))
- **ai:** endpoint POST /ai/correct — correction orthographique via LanguageTool ([4f105ef](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4f105ef719c0a1b2cad77b356ea5c814dbccc7a5))
- **ai:** réactiver le bouton correction IA — endpoint backend disponible ([f3daa7e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3daa7e24e240077905990b9dc36dc9388e25ac6))
- **ai:** réactiver le bouton correction IA — endpoint backend disponible ([244b225](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/244b22528f5075828d1013851b7c9ea8e4e9ab9c))
- ajouter composant ImageViewer shared + integration Biotools et Notes ([7078f40](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7078f40c2ab3f44b1c823fb9c60dfdc9ef25cfdd))
- ajouter composant ModuleLink pour liens cross-module ([0fb13b5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0fb13b59054ccce8e0a9279062b3fc346272da6c))
- ajouter GlitchTip (error tracking self-hosted) ([83c3284](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/83c328438f2ad495e09194f5b5675eaeda3038f7))
- ajouter indicateurs beta, page conditions, support dans activity bar ([ba11646](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ba116461e5291c226f1df9c2021047a5f13f4b22))
- ajouter mode de layout classique (defaut) ([dbf28d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dbf28d1ac64cfc1107a57276c79f693c1f289287))
- ajouter modules culture-cell, projets, meeting, reservation ([a71c530](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a71c53060ec476d3a9733e4e604a1d069d995195))
- ajouter modules Equipement et Emplacements frontend ([cd36df8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cd36df81a543ff33107dcd4d5830d36466fe558d))
- ajouter modules fournisseurs, cahier-de-labo, cellules-de-comptage, calcul-de-tampon ([8904fa5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8904fa58acbb24cbea80d8ddce7c04b60fabae9f))
- ajouter modules plaques, phylogenie, references, budget, SOP ([547c286](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/547c2862e66b8364e471611e8078c63390efec3d))
- ajouter modules stockage-cloud et archive frontend ([a08cc72](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a08cc72ecc136e913a36f031a5bcc9ae4098fba8))
- ajouter modules validation et alertes-oos frontend ([135fa41](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/135fa4182d49f5fe3c84671f7d283c1a462ab667))
- ajouter OpenTelemetry instrumentation (traces OTLP) ([d452099](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d452099798a83c34212442fa522a14e2533bc897))
- ajouter services backend-nestjs + backend-nestjs-staging ([bc7e51e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bc7e51e5e8df1f0ec14e49cfd0de4be425b1452f))
- ajouter services staging (backend-staging + frontend-staging) ([e6fa471](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e6fa4711bcfc70a7c8dfe104537b55ce79bb1d89))
- ajouter tour classique pour le mode classique ([320d705](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/320d70582d3e32a66fa2164b8d0838d9c5c092b3))
- **associates:** schema + services pour 8 enrichissements associes ([6991e4a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6991e4a859714aee8af81931c1d65c5872e6fe92))
- **auth:** ajouter verification HIBP breach password check ([7911987](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/791198713b781971ce1010b0e88c6cf877ae987c))
- **auth:** boutons Google et Universite (coming soon) + callback OAuth ([b1ae077](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b1ae07753796564104cb2d48a6bfd9596c7e9d46))
- **auth:** implement AuthLayout and AuthHeader components; refactor login and register pages for improved structure ([0b3c7cc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0b3c7cc319f0bdd80dca1e97d085913acffacab4))
- **auth:** implementer MFA/TOTP (otplib + qrcode) ([a7ed161](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7ed16199baf44b8ba442fbffd05086393a936de))
- **auth:** migrer les tokens JWT vers des cookies httpOnly ([fed5d8c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fed5d8c731ad5e169a95758f43fa198990f3555a))
- **auth:** mode invite centralise avec guards, banniere et acces modules ([01cecf9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/01cecf98285523311c5cf1c8783313fb19deb083))
- **auth:** mot de passe oublie, verification email, fix changement mdp ([ac488d6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ac488d608af59064a57992f919ae7b2d72a59040))
- **auth:** RBAC granulaire — guards PROFESSIONAL sur modules lab + module-access par rôle ([ebe8d2a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ebe8d2a2d0e9c7f41bfe3c5652747325dfd30a83))
- **auth:** refresh-token replay detection per AgDR-0186 ([fce1e26](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fce1e26fcdc5ef7c044882aa2ccde82647a64e79))
- **auth:** UI gestion sessions et anti-partage de compte ([5e8d6d3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5e8d6d3c97cd677b4265ee3f1d9275bc04ad2277))
- **auth:** update password minimum length to 8 characters in registration schema and translations ([9a4b846](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9a4b8462bfe2d81acc893043a0b7cd49445cb89c))
- **backgrounds:** replace AuroraWithSparkles with SparklesBackground for consistency across pages ([8bea24d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8bea24deac3d201f959e17940cbc6e8d66854a1a))
- **bacteriology, mycology:** refactor identification tools and page components using factory functions ([614512a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/614512ae9b9525411cf5bed3cb50040e9c3952d4))
- **bacteriology:** add confidence score column and dynamic column handling in bacteria table ([c2d9467](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c2d94679c65d55fe2eafdf811c1fbac01358d632))
- **bacteriology:** add internationalization support for bacteriology component ([0f39a6c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0f39a6c326dd4198672fd2d3c051a9575328f848))
- **bacteriology:** add responsive sidebar handling for mobile devices ([3ee2f8e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ee2f8ea1956fad622a985f85aedf77b0959373f))
- **bacteriology:** enhance identification tools with result handling and internationalization support ([894f112](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/894f112e3a3384a064973d75c6f11eca68bb8c3e))
- **bacteriology:** implement bacteriology module with detailed views, identification tools, and stats display ([5bd777f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5bd777f4b37add8a2b85c6338f4c135115eebb0e))
- **badge, detail-panel, module-page-template:** enhance badge variants and add plasmid option; update styles for better visibility ([a7735f1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7735f100a65e4c09de06c39e241407ea0fb431d))
- **biotools:** ajouter module BioTools — calculateurs scientifiques ([674d5b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/674d5b48ac80659da866940625ff332e16317b67))
- **branding:** logos corbeaux Munin/Hugin intégrés dans toute l'interface ([55d4491](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/55d4491c6e39730409dea74ca66aa2b242a7f58c))
- **calendar:** module calendrier frontend - vue mois/semaine style Google Calendar ([f115abc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f115abc099bd2d72ddaa2f51d3a8d3cac4017011))
- categories de modules dans hub, sidebar et menu ([eec24e7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/eec24e7a76a2cc30fd2583be1139e11caff31757))
- **cell-count,notebook:** chambre comptage, bactéries, lien SOP ([669bb0f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/669bb0fdcb27541f575b0afebda42b31d6f55b02))
- centralize accent colors and theme presets ([fe7ce76](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fe7ce763d2321ed9afdc4edff0a2f16063cb5c7a))
- **chat:** distinction visuelle expéditeur/destinataire en DM ([b5f4622](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b5f4622e12589459176aeccbd7bb125f31003c4f))
- **chat:** distinction visuelle expéditeur/destinataire en DM ([4bf7988](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4bf7988fbefc5cf8fa7f79212b3f9164635d37ac))
- **chat:** module messagerie instantanée (port Gaspard + fix Socket.io) ([#49](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/49)) ([dc6d1a8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dc6d1a877de038fb785d031f4641f9206db1d206))
- **chat:** remplacer regex HTML par sanitize-html + OTEL/Swagger env vars ([71ce842](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/71ce842aca9efac80744666a20b34bfa2e39fe80)), closes [#47](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/47) [#53](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/53) [#54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/54)
- **ci:** adopt semantic-release on main per AgDR-0108 ([138812a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/138812a4c10fac02eb4d2973f5bedecb9b9b8050))
- **ci:** réactiver CodeQL sur push/PR — contrainte RAM levée par VPS-4 ([bd5e2d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd5e2d10be2cc880791923364117b705c71ca04f))
- **classic:** ajouter UserMenu dropdown sur avatar sidebar classique ([3b0e537](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b0e5370ec556860c9e5afc45929e49b49f9b7a4))
- **collections:** settings panel sidebar + bouton engrenage dans selector ([0099dea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0099deaa024304f9028b733f80aedb779884f578))
- **collections:** wirer collectionId du store vers API dans tout le flow ([45bda47](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/45bda47d8b66f238f0a2831cdd202ebd39884c1d))
- composant LabelSelect + migration types vers labels BDD ([5549292](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5549292ac9616f5eba280730dbeeeadbf5c471a4))
- configurer SMTP pour GlitchTip (alertes email) ([7fe3534](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7fe35349d1cc64d21a7854441f46c5e074d8a171))
- **core:** branchement complet 28 features — pagination, optimistic, virtual lists, annotations, collections, presence SSE, offline queue, tips, favorites, batch delete, settings SPI, progress tracking, comparison, clipboard, retry, whats-new, permissions, soft delete + restore, event bus, lifecycle, export ([5945cbe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5945cbe1ad4c4581b8dfd9f6587d078791808378))
- **core:** branchement WhatsNew, presence, progress, lifecycle, access ([f3ffd87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3ffd8748e6f91e28f6272942ed6be7dcd6833df))
- **core:** clipboard, favoris, retry, tips, export et keybinding notes ([1c27488](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c27488f4b20ee79e998dc4dcbd9d83add6669ca))
- **core:** edition inline Notion-like + auto-save au blur ([23a18e1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/23a18e14c6854203d1fc94c05056c7ebddc4f588))
- **core:** error boundary, optimistic updates, event bus, virtual list ([a7506ed](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7506ed1ed6a95c206c25f06e2601308c9aeb781))
- **core:** lifecycle hooks, settings SPI, tips, permissions dans ModuleDefinition ([172162f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/172162fb3583b73a4410621ad0e9ed38dd51df2a))
- **core:** rendre les sections SectionsLayout cherchables dans la command palette ([2e0179e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2e0179e98758c2b1cc4249cd4ca29533998ff0d2))
- **core:** unifier favoris/pin — renderFavoriteAction polymorphique + filtre favori dans collections ([1e61ee3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1e61ee3678d649b5834bf0b700a2b76d62533958))
- **dashboard:** widgets customisables avec react-grid-layout, settings et container queries ([3a6f9c8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3a6f9c8f11b58bf72f37f59c33393e0ad895a7a2))
- drift frontend — endpoints manquants + shape mismatches ([b8a9e13](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b8a9e136e0bbafca1091262bfea254137744d19d))
- **email:** ajouter circuit breaker opossum sur service SMTP ([140b87b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/140b87b9df15d3019adf72149a7b3dc4672f74f1))
- enhance AppShell and Breadcrumbs components with conditional rendering for module toolbar and filters ([87e311a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/87e311aa132527259adcc59d48cd240dcb1df05c))
- enhance breadcrumbs and module toolbar integration with path override and group visibility management ([cc29f49](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cc29f49151126cdb993d270b40d486888d9e63ef))
- enhance command palette with federated search and improved UI ([78d037f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/78d037fe56f4c4b2aadfa5df1aa225d68c813292))
- enhance error handling and localization support in ApiError and useApiError ([c8d479a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c8d479ab1ea35aba537e26458119d288d9ee5218))
- enhance filter panel functionality with group visibility management ([d686b0b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d686b0bb2f88134a24417eed086d5b71fa78a9b4))
- enhance global sidebar and tab bar with open tabs management and improved UI interactions ([3825ce9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3825ce9f04aac039ca1dbd8af3a1f8aeaab51683))
- enhance MenuBar and dropdown behavior with portal rendering and click outside detection ([875af59](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/875af5948e9e466ef560b2e48ef9aa9accaa7e25))
- enhance MenuBar with split module support and dynamic labels ([d74e9ad](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d74e9ad151969695b3d71ded69eb488356291ee9))
- enhance module header and layout with new actions and sidebar functionality; add reusable slide panel component ([996a282](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/996a282430f143401eaeb987c6aafe0be150b359))
- Enhance panel management and localization ([18469ba](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18469ba8ec093e4d342b128f5822a4d359485842))
- enhance PatternBackground component with theme-aware dot colors and improved gradient styling ([4e3b174](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4e3b17479887b664396e32f9b11d15ee4490ca03))
- enhance sidebar functionality with dynamic zone resolution and draggable eject zones ([7ce5736](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7ce57361e281ff71d593f693b38dccf7ad5446a4))
- enhance status bar functionality with split group support and item grouping ([14a34a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/14a34a718f126bbb6afe3de618070f64b5c96d72))
- enhance UI components and improve layout responsiveness ([33f26e6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/33f26e63ef5beac251d3212402f27e7b3f1303f3))
- enrichissements modules associés — frontend (8 features) ([#40](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/40)) ([311e983](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/311e9832595c64767178e1ad648598ba74cfb532))
- **error-page:** add ErrorPage component for handling route errors ([bdf85b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bdf85b1b31719ad89c9327f53471de7647350e7d))
- **errors:** add localized 'Oops!' message to error page ([9379e80](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9379e807aa6fcc01f378473998874b36ff7c4388))
- **export:** add CSV export functionality for bacteriology and mycology modules; enhance export column configurations ([1c8a68d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c8a68de75d2ebc47b8d10fe9c2fb113b5658408))
- **feature-card, home-page:** add hover effects and customization options for 3D rotation and background color ([8a8dc5e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8a8dc5ec0bfcf761fc8275d8ba0aaac655bac870))
- **feature-card:** update background color and border styles for improved visual clarity ([32ab857](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/32ab85719333c468c2d6b65802d2ad4f86de820f))
- **file-storage:** ajouter service getStorageStats + endpoint controller ([4045fe3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4045fe33d14a49d446378b1233a830fd09dca7b9))
- **file-storage:** quota stockage par utilisateur (500 MB défaut) ([b91930f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b91930f1ea345a074c05d2611a429e256d74f625))
- **file-storage:** quota utilisateur + validation taille fichier ([0f7f632](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0f7f632c7eeafb8ee3d507f032b055c47d105b28))
- **file-storage:** quota utilisateur + validation taille fichier (frontend) ([61d0414](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/61d0414350eab81e90167570cd31508e20c84829))
- filtres dynamiques depuis labels API ([87ee311](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/87ee311b71919b05941beef7fc044fe72e0b4a3d))
- fix contraste dim + arrondis shell Arc-style ([fdd8ad9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fdd8ad9733a307a4122c0cbc9450b34fd9098b00))
- **frontend:** aligner sur API /api/v1/ + fix CI CodeQL ([3dc22be](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3dc22be942a70efb6903f57d5c5d59027f885ae2)), closes [#21](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/21)
- **frontend:** enrichissements modules associés (8 features) ([91029fc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/91029fcec35f6438bbb8cc14a5f68a2b918935c5))
- **frontend:** features visuelles manquantes — PlateViewer, Kanban, Gantt, Recharts, lifecycle ([f3bbdb4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f3bbdb443327f70321b535ee7524923eefa5240d))
- gap entre sidebar et contenu (style Arc) ([8540230](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8540230bfd041c03fd1a293c21129b7ae882fdb9))
- **generic-identification-tools:** set SidebarSection defaultOpen to false ([d1cb315](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d1cb3152aaa8ddc97604f77bb06775ec6f4bcdff))
- health endpoint + GlitchTip wiring (PLAN-MIGRATION phase AUDIT) ([2522e73](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2522e73d7fb52a77e365cf21a8a11a15a8c46202))
- **history:** historique persistant undo/redo + factories CRUD generiques ([bf7b627](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bf7b627121efbf8a22dd97bd961aa080edb1f534))
- **home:** adjust PlatformCard width for improved responsiveness ([a143dc4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a143dc463dc27d8df8ea40d802156e42e9e14612))
- **home:** update PlatformCard component width for improved layout ([bc5bb5e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bc5bb5e352c37eafb6192f01d839e1cf726e1855))
- **hub/branding:** icônes SVG custom + logos corbeaux Munin/Hugin ([#349](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/349)) ([2761089](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2761089295d826a44bde294c6ffcbfef275ef281))
- **hub:** icônes modulaires custom — squircles gradient par plateforme ([668343b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/668343beab52de977b81a45a83e589d9e11f4595))
- **hub:** redesign cards modules — layout horizontal icon+titre+description ([1c0a335](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c0a3351819664b248738b176fae40f8bde3d306))
- **i18n:** add new registration feature descriptions and improve validation messages ([24a8fdf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/24a8fdf2c57b7fb592e69beb46f434a09e5c28be))
- **i18n:** add new translation keys for atlas module and integrate into MuninAtlasPage ([40cd316](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/40cd316cde6255d8d13939129e5e8e349344d818))
- **i18n:** enhance type safety for translations across components and update translation keys ([81be7c7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/81be7c770f642cddbba50fc5275b16cd60551426))
- **i18n:** implement translation support for various components; update labels and placeholders for improved localization ([289934e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/289934e0d56c40f80e77f829b4bef3d5d0f5098e))
- **i18n:** integrate i18next for multilingual support and update translations ([5db4bbd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5db4bbd647d484f22ed3e492a3444f73782aec18))
- **i18n:** integrate translation functionality across components; update labels and messages for better localization support ([bfe6355](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bfe6355218d9a29fb81af7017fd7465fe8047e3f))
- **i18n:** refactor bacteriology and mycology components to use translation functions for improved localization; update identification configurations for better structure ([408bc34](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/408bc349383d4811af0e5bbee2e4cc60663dd910))
- **i18n:** traductions pour les 8 enrichissements associates ([f57120c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f57120c77a4312eb50c2f35fca1eb5ea35af73ea))
- **ide:** SVG icons dans tabbar, menubar et explorateur IDE ([d8906f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d8906f6046b5300bee3bbc13d170d96f3cf1b4a3))
- implement admin and user support ticket management components ([fe96c94](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fe96c9403ee258426a53e524cccee276366efca4))
- Implement bottom panel with activity log and tasks management ([e9e0ea0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e9e0ea064e53c64909ee86d51556797eb7899cbb))
- implement centralized API error handling with ApiError class and ApiErrorAlert component ([df36bbe](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/df36bbe28f78a7bced5a886f840471fe1a6a6d9e))
- implement customizable keyboard shortcuts and tab cycling functionality ([17ad8a3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/17ad8a32bfb48d7b2180ec5c566bd55a67d6f265))
- implement density and sizing settings across components ([53b318e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/53b318e8a72f9998e2f7a6f6cbb9049f89141b0d))
- implement drag-and-drop functionality for customizable dashboard widgets ([a1ef340](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a1ef340c532c079f22cf137b39b5496021debabf))
- implement filter panel state persistence and enhance module toolbar interactions ([469233d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/469233d26ef0163d370846749396e37dda1bed18))
- implement Gram Overview panel with dynamic tab registration in bottom panel ([96ebcab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/96ebcabc5e772890b36337e61ea670946fdab9c3))
- implement horizontal scroll support for DataTable with wheel event handling ([b84fd0e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b84fd0ed35b7f49ddc8b0992efe9cd5df8956b29))
- Implement language and theme management with Zustand store ([98d0691](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/98d06917f478efe123216b5cebbaaf7dcb776490))
- implement multi-group support for module detail and filters ([edd55f0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/edd55f06ab9f097a79bb6e741097c08114d8d35f))
- implement multi-panel stacking for sidebars with tabs and resizable layout ([a41961a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a41961abd1007f313e23054aff9635ae219efceb))
- Implement professional tab bar with drag & drop functionality ([35ef9f0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/35ef9f0ae1c34548a2485ebbcc3cd8dc8467e8f8))
- implement resizable layout with new panel components and state management ([678f53d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/678f53d0706f00f9ad6f39a82a37797640506453))
- Implement reusable Alert component and integrate it into Login and Register pages ([02931fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/02931fa350cb5874840882b0420db1beee02f600))
- implement shared context menu for various UI components ([6fdd79c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6fdd79cd2253fe9bea0d47553b500fc8d1128810))
- implement sidebar layout toggles for filters and details with tabbed and stacked options ([60001ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/60001ecceafef9af2866b8db45631769121c713d))
- implement sidebar mode customization with dock and overlay options ([2f6a45c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2f6a45c3b8938e281bbe1e70b10489cc3c073d40))
- implement status bar with contextual information and online/offline status ([6db30c1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6db30c106ae8ef1841b4ef6e11125f1b261f4b22))
- implement support ticket module with API, components, and hooks ([db90b19](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/db90b19b0b28e72039a3c6451183547f0e7254d5))
- implement unified panel management system with dynamic registration and rendering ([da3ea91](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/da3ea91d15f45cdff24ae7f5fa0ade52e1d67567))
- implement WaveLoader component and update LoadingState for enhanced loading experience ([6ebc3eb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6ebc3eb12f461dd3e23c0e385ab47acaafce67f8))
- implement workspace snapshot functionality for module layout capture and restore ([5bae0d9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5bae0d9870a762056feb8f5c039beb2cf9a8049a))
- implémenter les services plateforme favorites, progress, history, presence ([#20](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/20)) ([3111e7b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3111e7bc0f0e69762f31bffd5fa581edff665356))
- import APP_VERSION in beta conditions page ([d96124f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d96124fb24c452e8430a5f4273a3d75cebc42954))
- improve row hover styles in DataTable for better visual feedback ([c78a90b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c78a90b66c07e579d293d9cf2ca0e65e75b92870))
- **infra:** ajouter backup PostgreSQL horaire vers MinIO (RPO ~1h) ([d8a0bec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d8a0becc2c7b2d397e20303bc2ac1ec1a7684acf))
- **infra:** ajouter Forgejo + runner au docker-compose ([3dfacf9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3dfacf9de999f21e30e831ab07473edeb0a940bf))
- **infra:** ajouter TOTP_ENCRYPTION_KEY pour chiffrement AES-256-GCM des secrets MFA ([32a4c24](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/32a4c248095cf5228892c436d5fe99034ae65baf))
- **infra:** ajouter variables OTEL_EXPORTER_OTLP_ENDPOINT et OTEL_SERVICE_NAME ([c3e6bc5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3e6bc5943d0231cb6bd9f66b361a14995bca69e))
- **infra:** basculer prod sur NestJS + décommissionner Spring Boot ([247b234](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/247b234ecf0f2845b089d84efe19cc0b255758ed))
- **infra:** basculer prod sur NestJS + décommissionner Spring Boot ([14d183e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/14d183e6905de8f637d07815ddf725097ae5de38))
- **infra:** passer MINIO_ENDPOINT/ROOT_USER/ROOT_PASSWORD au backend + depends_on minio ([7bdbc20](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7bdbc209ae0ba74185de976d833df0f03b767cf8))
- init projet NestJS — stack complete guide EBSE (41 decisions) ([dedf888](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/dedf888ad3a3ba2166a4c3b34413b7f8cce91442))
- Initial frontend setup with Vite + React + Tailwind + Zustand ([3dbf1f1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3dbf1f1725fa856ac4b2121b38ab6b501b66dadd))
- integrate density settings into global sidebar, form page layout, and ticket detail panel ([3f7b891](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3f7b891e514f5c312693cdad566e0996c8bec06b))
- integrer Sentry/GlitchTip pour le tracking d'erreurs ([63dbb2b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/63dbb2bd1ed92d873c04196b98f608b9721bb7b8))
- integrer SonarQube dans la CI frontend ([c09c554](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c09c5542e1bebbeeaa3372d664d83c5b9a4008d3))
- Introduce ModulePageTemplate for Bacteriology and Mycology pages ([0d10ad0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d10ad0be9cd09433dff552444db6dd26a541017))
- **inventory:** ajouter module Inventaire frontend ([8cfb5f3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8cfb5f3acd442f20493457dbe3eb48cb1c54dc13))
- **lab,reservation,suppliers:** templates pre-faits, dispo equipement, items inventaire fournisseur ([d3f67ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d3f67cabeb9efd19f1ad84b40cd8f67e66def609))
- **lab:** add Hugin Lab page with module integration and loading/error states ([395df24](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/395df24826f5558dc2e74bfbf6093a0f28c6fdb8))
- landing page sections, footer partagé, nav atlas/lab, QuickSettings ([7202be0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7202be0951ee8432878abb49102e1fbacb48212e))
- landing page sur / pour les visiteurs, dashboard sur /home ([fd04a98](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/fd04a988199f5eebf7f16164e3e96958f764b143))
- **landing:** animations CSS par section + alternance fonds ([275d677](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/275d677c7ac23fca092adaa3c74b8c29bae99796))
- **landing:** animations granulaires sur les elements internes des visuels ([4bebcf2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4bebcf2677fc3bafcf36aecd3ddfb0a88ce5d44c))
- **landing:** animations hover et entrée sur tous les visuels ([f5c9f9b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f5c9f9b2eb29d49729b7f516713ba94f4c9076f0))
- **landing:** backdrop-blur sur cards pricing et comparaison why ([2e80390](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2e8039010ddabe8ea87d48e423e8891a016a5845))
- **landing:** couleurs icons sécurité via CSS mask + bg-primary (theme-aware) ([86f31d7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/86f31d705e092eac54e9ac338be1aaf2fd46790b))
- **landing:** embla carousel pricing mobile + simplifie scroll (section only) ([93150fa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/93150faa317fd4df4b4c2976099c37e73c1d7987))
- **landing:** enhance ModulesSection with search and filter functionality ([57c45ec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/57c45eccafaaa380ba00b9e4d0a4a415882ef378))
- **landing:** icônes SVG custom dans mockup, section modules et ravens sans fond ([061843d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/061843d681849d878b739258ab4a22af162001f1))
- **landing:** mascottes 3D animees dans la section "L'origine" ([2bb3453](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2bb3453fde03e81e04a42892b7b8526ce2e5cd19))
- **landing:** menu mobile plein écran + navbar épurée ([5fa1027](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5fa10274917b7d97a48c279882e4ec38e6ece2bc))
- **landing:** mesh gradient hero/showcase + reorder TrustSection ([#346](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/346)) ([ae2581b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ae2581b97f36b3f3b72035f8710e0eb374dc16f3))
- **landing:** mockups CSS, scroll cliquable, sécurité symétrique, netteté ([7a1cfcd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a1cfcde9dbc3a61ac258837db1c0626b44c1098))
- **landing:** motifs oiseau+ADN en image composee unique ([afa1984](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/afa1984cb4763be5151941aec953a0dbf181ce62))
- **landing:** polish sections Trust, Why, Security, Modules ([39104d7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/39104d7f61e291163025ebbc5c4818542f2d0a02))
- **landing:** redesign sections + audit contenu + DRY boutons ([5abeed6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5abeed6aecb2e48b07cd703984f782a066b84c97))
- **landing:** refactor scroll + hero épuré + sections centrées + progress bar ([225f421](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/225f42124478cc5bb7cfc43fd79ad6c247672036))
- **landing:** refonte landing page — navbar transparente, section origine, réordre sections, accents FR ([048fbb8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/048fbb80ffff4e0002b3a1278fa8688f503b2029))
- **landing:** remplacer stats hero par device showcase anime ([74c63ea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/74c63eae09a5ba156ec671dfbb30aa9e705ca522))
- **landing:** scroll fullpage custom, navbar simplifiée, effets premium ([b9dfa84](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b9dfa8434969e57c551fa14dc3259a4bc5ae068e))
- **landing:** showcase fullscreen + contraste partenaires ([be6fe09](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be6fe09badd71b05eb271ba12c5d4eb50a15c617))
- **landing:** sync modules section + i18n + quick-settings ([73d9003](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/73d9003e52da83fb7fefc75081ef99c229cdc13d))
- **landing:** système blocs atomiques — desktop sections, mobile blocks ([667f3e9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/667f3e97d9b22d6711e4a92ca184c05d4f770f0e))
- **landing:** tagline hero en primary/90 ([cbf8c85](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cbf8c85e379fdea73bdcbb14669fd3833b2b5bdc))
- **landing:** texture grain post-showcase + fade mesh hero ([8a37bec](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8a37bec85e4cb54a268f55e5b9bfb9150cb158d3))
- **landing:** upgrade icons section sécurité — icons 3D Recraft V4 + logo OLS ([87ee0a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/87ee0a76420f4d394114eab11a5d1dd2c7ae277d))
- **landing:** varier layouts + security couches + origin avatars ([e2045c2](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e2045c20d053f82d0086686a465925ecd3f0db78))
- **landing:** visuels dominants + responsive mobile + refonte sections ([3d88447](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3d8844713721603828d4a5d73bf41507555349ca))
- **landing:** visuels premium + screenshots + grid cassé ([d8436ea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d8436ea61e9aa71c2060b6680eee3f2f45b4a819))
- **layout:** update grid layout for Hugin Lab and Munin Atlas pages ([4a0221a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4a0221ad94cf81671b1a622c8477a6523b7488bf))
- M3 surface tint + hiérarchie 3 niveaux + fix contraste ([1cd98ff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1cd98ff4111e3dd821af209743582cc63d31648a)), closes [#b45309](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/b45309) [#006b54](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/006b54)
- **mail:** module messagerie interne style Gmail (MVP) ([6e30a99](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e30a990c3f0ed0185a7c74e3f397092bdb86732))
- **messaging:** endpoint download chat-files authentifié + presignedGetObject MinioService — closes [#69](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/69) ([be857e3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be857e31564146fd44349bab5431ac7b282963e8))
- **microplate:** grille visuelle complète des puits + couleurs par sampleType ([c91e09e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c91e09e035c84bfa9e4b772fe0d4efefa1a40264))
- **microplate:** sélection multi-puits et copie vers une autre plaque ([#300](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/300)) ([1efb9aa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1efb9aaa6c387599f0f7d3c6a25efe4704b5bf30))
- **module-access:** ajouter mail et video-call aux modules COMMON ([d66e111](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d66e111a4cc4db52c1cada6db44c3a2065c84c28))
- **module-header:** update view mode icons for improved clarity and consistency ([18f2f39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18f2f398050d85500485cf6031266c9be8513239))
- **module-icons:** add 'help-circle' icon to MODULE_ICONS_MAP ([e0f4690](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e0f4690bd6c1d1cb3c9d7a13a825fdd119fef860))
- ModuleLink auto-selection via ?selected param ([a7d59cf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a7d59cf8e52a73a80dca2ec371d72a9070b1accf))
- **modules:** polish beta — sélecteurs, DOI auto-lookup, cellules, SOP ([e542191](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e542191ca753f7b956b439f5a433425644b43248))
- **modules:** restaurer le detail panel au retour sur un module ([8af6dfc](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8af6dfcf5f0c214e0223bdb9a90db6af93e413d4))
- **monitoring:** exposer métriques Prometheus NestJS sur /metrics ([bd5f248](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/bd5f2486b69d6e0a3d0311c5842c68d97bbc65e0))
- **monitoring:** scrape NestJS backend dans prometheus.yml — closes [#64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/64) ([b91ae02](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b91ae02970dc1a98275e3bbc64f87b0766ca4ae4))
- **mycology:** add Mycology module with API integration and UI components ([cecd5ea](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cecd5eabfda78e38b1dad9587a81958a39a42bcc))
- NavigationBar + refonte barres de chrome (Arc-style) ([c62c294](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c62c2942b4598168bf10dd890b73f7dea3340487))
- **nav:** sous-menus collapsibles par categorie dans sidebar et menu ([90a3f69](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/90a3f69b8fd7e138f2e0fdcf1a1e3bf000f1b15e))
- notifications temps reel SSE + nouveaux types ([ae96cdf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ae96cdf63a79f8ec7216371245eef2d3585a6ee2))
- optimize tab management and workspace store to prevent unnecessary re-renders ([c7f744e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c7f744e3e0c025b281e8fd3a1cc9b4511c5f2aac))
- **organization:** gestion sièges + pricing landing ([#39](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/39)) ([5c2df3f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5c2df3f8c585a1aec323a7bcaf4e17b72e7127bb))
- **organization:** module organisations frontend complet + refactors architecture ([deccad9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/deccad9da2cc46fbf44a49d33f42d5f6fd41ab84))
- **organization:** système de sièges beta ([#23](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/23)) ([9d43cad](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9d43cad45642713987aeab2c6ad8200ae395d2a2))
- Phase 1 — module archive complet (premier module migre) ([3b6cdcb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3b6cdcb9d69810e2ba9f810b4848a83fb6a27979))
- Phase 2.5.B — wire real ownerId partout (29 controllers) ([d14556c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d14556cfd1904d37a9dd0d64d44656f168f7fc69))
- Phase 2.5.C+D+G+I+J — email verification, password reset, rate limiting, sessions, guest mode ([4f12078](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4f120782280c040866e643a74ff9051c2084c68a))
- Phase 2.5.E+F+H+K — OAuth, fingerprinting, exception filter, schedulers ([217d8db](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/217d8dbb1a86bcbfa783a40886d2f29489c39006))
- Phase 2A — 6 modules coupling 0 complets (7/34 total) ([5d51819](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5d51819b6445df6e360fee2285f43179d508d780))
- Phase 2B — 14 modules coupling 1 complets (21/34 total) ([e53fd0e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e53fd0e68d9e76723476020cfc0b75897a9f6fc6))
- Phase 3 — 7 modules coupling 2-3 complets (28/34 total) ([6219fae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6219fae7948f84b4d8028202db2365da7fded6e1))
- Phase 4 — 4 modules infrastructure complets (32/34 total) ([1375ba6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1375ba6bb61851a91fc98a83aef67cbf1515c29c))
- Phase 5A — auth + user minimum viable (JWT + sessions) ([3ed570f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3ed570f2b99eea710a3aa7834e2a0ccd079ecb5d))
- **phylogeny:** mode visuel SVG pour les arbres phylogénétiques ([#299](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/299)) ([3be6b5f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3be6b5f91b5afa01c92afd7250952dd9fce4efc0))
- **platform:** CTA dans l'empty state — 3e élément EBSE grade 4 ([9f17aaa](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9f17aaac26d868f9d5d27291c12bf5d999c4d852))
- **profile:** selection d'avatars predefinis sur la page profil ([a8409e6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8409e65ee5b8774793a8fa92440aaaa935d9685))
- progress widget enrichi + duplication collections ([c3a5394](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c3a5394c7cf8aaa63abc34ec2eefa878ce440bbc))
- progress+favorites sync backend + sous-categories menu/sidebar ([89f8cb6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/89f8cb68a95c0e6f47d24cfcd2e061afcf2e1beb))
- **project:** gestion équipe — rôle OWNER, membres initiaux, contributions par technicien ([657e382](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/657e38298aef196aeffab2b62db8276e57481da9))
- **quick-settings, user-menu, avatar:** update button styles and add transition effects for improved UI consistency ([b3ff28a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b3ff28aa5bf75b6eb64880b1987bac356d17f828))
- **quickshare,support:** ajouter search provider pour recherche federee ([33f0d48](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/33f0d48ad55cc782f9d14bb07a40dedd6243fdb7))
- **quickshare:** migrer le stockage de fichiers vers MinIO ([#150](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/150)) ([5cf79c5](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5cf79c522a730cd4ebdb48cbdae2edb197b79e41))
- rediriger les utilisateurs authentifies depuis les pages publiques (login, register, welcome) et restaurer la page demandee apres login ([453df87](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/453df87d1d04c28d901cd31b259618eefe0ae6f2))
- refactor activity bar and related components to replace 'filters' with 'tools' and add detail panel support ([3eab9d7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3eab9d728bebb16b2d83a5d4ca6088653469e696))
- refactor activity bar and related components to replace 'filters' with 'tools' and update icons ([107f263](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/107f26374aa80e4b15bd7468b0e053f93047ad8c))
- refactor applyTheme and updateFavicon functions for improved theme handling ([f724754](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f724754ebf7c044fea25941aec6be4bff657ef9f))
- refactor comparison functionality and add comparison helpers ([d2a3430](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d2a343016d63381b513810afb7da96d9dae945b2))
- refactor favicon update logic to respond to browser theme changes ([8a9fb1a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/8a9fb1a98d76cf3c4b49f700053445c617101fe0))
- Refactor icon handling by consolidating getIconComponent in workspace-utils for reusability ([a847cb0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a847cb0daa3dd6abac2aeef308c5a7802a15591f))
- refactor split editor pane and tab bar for improved group management and synchronization ([3acdc49](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3acdc495d0a2dbfcbbc2c33dcddca8222b5ebb45))
- ReferenceCollectionsController dédié + ReferenceDto.from() + nettoyage reference.controller ([310dfe7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/310dfe70022e89751d538682b4da3d91e292c180))
- refonte complete landing page (/welcome) ([90b5d94](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/90b5d9449e3867d9d53c22963951f85e142af05a))
- remove tasks tab from bottom panel and related functionality ([f72d017](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f72d0179dd93ab0b503cedefd8a282d4c78bcc20))
- remove unused imports and improve component props for better clarity ([ce6161a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/ce6161a5a27662133c24174f7019f264c29fd82e))
- renforcer ESLint + Husky pre-commit + lint/tsc dans le CI ([218716d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/218716d72ebfc885a9bbc1cbc22aa80f950bbbfd))
- replace Hash icon with Search icon in ApiCodeIdentifier component ([47931c9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/47931c97207176417187eea6994ad25cd3faaa6f))
- resource limits sur les containers (mem + cpu) ([75d6c25](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/75d6c25dea3dd34aa6eb2da20df79db240616c43))
- securite, accessibilite, pages legales et RGPD frontend ([e404f70](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e404f70df0826a025b82824ca566a66ea010f706))
- **security:** supprimer unsafe-inline de style-src CSP ([#167](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/167)) ([6c876be](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6c876be81448196a260516feff857951f545b30a))
- **seed:** données test complètes pour tous les modules + fix typecheck ([6443bd7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6443bd7e635504f231690ca2a45cc5d780ea3ff8))
- **shell:** accent neutre pour pages systeme (settings, profile, home) ([2ee689d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2ee689d9c7fb7c9c7ba20f3be457a7d7e9a4e7cc))
- **shell:** ajouter systeme history undo/redo + brancher module notes ([5b3720e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b3720ecff34df298534a8554711a04d01f514ca))
- **shell:** bouton masquer sur toutes les sidebars + nettoyage menu Affichage ([a1a02ca](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a1a02ca93fa74cb0ce175d3d5980483b431d746a))
- **shell:** connecter tous les modules a activity log + history undo/redo ([b411bf8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/b411bf83c852d215356a077b9894d8f7adc89557))
- **shell:** rendre l'activity bar generique pour les modules ([6e3abab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6e3abab2a4874c61397de79ac2acdef25b25e7c7))
- **sidebar:** categories fermees par defaut, auto-ouvre selon module actif ([18371a9](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18371a9a1367a0d000d1713c0db182c26c99723f))
- **sidebar:** fade indicators haut/bas quand la nav est scrollable ([398883b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/398883bcde3369e7086ebada5e5f31b99a576181))
- **sidebar:** implement sidebar store with open state management ([1cb6a1d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1cb6a1df63fbdf03381b439b460fbf3772474d54))
- **sidebar:** redesign sidebar classique Infomaniak + ModuleIcon + category icons ([c60306a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c60306a875adb87b971bf71cddc98846dd57086c))
- **sidebar:** scroll shadow en degrade sur les cotes ([119b821](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/119b82123625ea39be9422cec30ece202746db15))
- standardize accent colors for bacteriology and mycology modules; update quickshare accent ([969f929](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/969f929295d82df5c8de31c2ba1550510d41c936))
- **storage:** migrer file-storage et notes vers MinIO — remplacer fs.writeFileSync ([01d9ad6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/01d9ad6c41460660a604de8f0fbea809dc0e6593))
- support staging deploy + nginx template dynamique ([4e27775](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4e2777502d9b7f9bd63616db6421875f9f9e6298))
- synchronisation des preferences utilisateur avec la BDD ([417a945](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/417a945a46eaa9aa576ce9ee8150ae7f8ea20da9))
- systeme de collections unifie + renommage StudyCollections en Signets ([2c1672f](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2c1672f385f12331cd3865154fb6067f98954008))
- **test:** ajouter Playwright pour tests E2E ([efde75a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/efde75af3608b3d7016219081b40763647bee921))
- **test:** ajouter test integration RegisterPage ([a461e56](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a461e56ff04b9fac02d02406dd097b893dff81b7))
- **test:** ajouter tests integration pages + unit store auth ([cfbe3a1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cfbe3a15d34724233548c2846806473bed9a4ea9))
- testcontainers, Dockerfile, CI/CD, deploy-ready (PLAN-MIGRATION) ([656666c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/656666c39bd94361baf50517040bd4d2040d244a))
- **test:** installer MSW + premier test integration LoginPage ([d2675a4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d2675a4b26161a1b34bb6b23644b42da01d353ba))
- **tests:** sharding CI + 2eme runner + conventions + cleanup ([79cf722](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/79cf72207a8cce99568b2ba8076c7d4bc136c5eb))
- **theme:** ajouter preset Odin Vivid (dark + light) ([9dc0ca1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9dc0ca1e74352a93a8ff4764563f9f109518e666))
- themes colores (Blossom, Lavender, Odin Vif) + hierarchie glass shell ([00214a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/00214a70110f4a29ea5addf09622145415b7563c))
- tooltip noms complets sur les liens emplacements ([7c8eb34](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7c8eb34117d64d57498c2228fe52dba2015b87f0))
- **ts:** activer noUncheckedIndexedAccess — correction des 134 erreurs ([414ba3e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/414ba3e1edb9cb6ff229cd8e63d12e469ba8073a))
- **ts:** activer noUncheckedIndexedAccess + correction 134 erreurs ([49771d0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/49771d019e5a4394a0ad95fcf7f2e6cfbcf4422d))
- **ts:** activer noUncheckedIndexedAccess backend ([43171ff](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/43171ffe0e21e2b3fa4a97f7a61c99250a0e62b7))
- **ts:** activer noUncheckedIndexedAccess backend — correction des erreurs ([e4bbb11](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e4bbb11103ff6565e1af71c59e7d1ce24e41fc71))
- **ui:** add Tooltip component and integrate it into bacteriology and mycology configurations for enhanced user experience ([82303fd](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/82303fda229c6876a0840264c9b4fdc08c4ffe04))
- **ui:** composant Textarea avec spellcheck natif et correction IA integree ([3486b05](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3486b0510535bfbd4bd846da6dd810aa93fbf50c))
- **ui:** librairie composants overview + panel bottom mycology ([5f6388d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5f6388d9062844586127344ffa287e9726096327))
- **ui:** refactor GlassCard component to use cardStyles for improved consistency; implement DashboardPageTemplate for modular page layout ([7a07c1e](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a07c1edbcca957be05765346f12f16fdcfb793f))
- **ui:** remove GlassButton component and refactor useLogin hooks for improved code clarity; add Spotlight component to RegisterPage for enhanced UI ([7ec896d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7ec896d57c2448604fde1e61248a2f9408f83012))
- **ui:** tours guides interactifs + refactor glass DRY ([cb84d7d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/cb84d7d66dd4e76c9d44a86976179642faf4ef27))
- undo/redo dans NavigationBar en mode classique ([c9dd53d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/c9dd53d5a7ee98caf6ec13c3d7c4023f0df34653))
- update application name and improve home page subtitle with additional action text ([95dccd3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/95dccd31f0361eefac669c1e84a3aa4e0b4f5897))
- update AppShell to conditionally render Breadcrumbs based on visibility ([f254c24](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f254c24ba068de5bc3f4ead160706cb4159658bb))
- update background components to include GridBackground for Hugin Lab pages ([9e373b1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9e373b13f59f728b6f030d10c50d7be76c7a1c63))
- update button tests for localization support using i18n ([40c35c8](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/40c35c8f6dac99d98a20ff940834b5aaa5c6be0f))
- update card styles for improved visual consistency, remove GridBackground component, and introduce PatternBackground for flexible background options ([a6f42eb](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a6f42ebbe302700c3cab1a0cf9ddb7b3e041b031))
- update color identity for Munin Atlas and Hugin Lab modules ([d0907d0](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d0907d0cdb07b6ea21d4d44f8625b35b967ce2bf))
- Update component styles for responsive design in GuestMenu, UserMenu, and HomePage ([6333181](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/6333181af8b4c069895b457cf1f5eded064c6c07))
- update DataTable and StatsBar components for improved loading and empty states styling ([9ba4dcf](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9ba4dcfe794d4b12e023c5270bd183ec2cdba190))
- update detail panel icon from 'info' to 'scroll-text' in activity bar ([379bdda](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/379bdda64942f176be434a464578a97fddb84676))
- update filter references to use 'activityBar.modulePanel' and replace filter icon with sliders ([1439208](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/14392083fc9ec75f434a1926b9e9a6179231c544))
- update i18next-parser and related dependencies to improve localization support ([f25166a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f25166ab569722dbb4ce9992b44f6a9a60d772ba))
- update layout for panels to use absolute positioning for better content flow ([951a622](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/951a622e7febe084cc9e100a78f5dbbed027f2fd))
- update ModuleCard styling to use grayscale effect for locked state ([99785f6](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/99785f6d00bfde720b6604c2d8b766c7766aff08))
- update sidebar and detail panel headers for improved clarity and compactness ([1a6bf43](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1a6bf4378132b90e271a33f7813a5baf3ce9128f))
- Update tab bar and module header for improved responsiveness and navigation ([367d03d](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/367d03d09a43db685d47cf3a51c806ba1c949925))
- update tab bar shortcut title to use localized keys ([60c12a7](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/60c12a7e9be8cce5a396577751ebcb55ead7fe47))
- update theme handling to detect OS color scheme preference for first-time users ([44d7a83](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/44d7a837f529bbd937990b55cb69982dcb2ed797))
- update UI components with improved background opacity and shadow effects ([0d664f1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0d664f1a6a9b671d5e82e5fcb8524812d40d1f5e))
- update UserMenu button variant and styling for improved UI consistency ([0a93d61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/0a93d6196f3441b5bcfbe50ea553783369370d32))
- **user-menu:** update role mapping and add localization for roles in user menu ([a8fd0d3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a8fd0d3a893124cdf7ffd40ffcb5fb25832cf23c))
- **ux:** LoadingState sur Suspense, OG tags, fix commentaire enum ([5b08b68](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/5b08b68fe8502a883a3719eb87dc8ed10b964d27)), closes [#61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/61) [#63](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/63) [#64](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/64)
- versioning automatique sur merge staging -> main ([1f03aab](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1f03aab14bfcc383a8e0a106c6d93703c51bbfd1))
- **video-call:** module appel vidéo WebRTC MVP ([7a55571](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7a55571fa7c4c5e5ec26d7bf0fe4f200a2450ec1))
- **view-mode:** implement card view functionality and add related components ([9f03520](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/9f03520c40784520e4d3b069ccdb175c3268fdeb))

### Performance Improvements

- **landing:** bake gradients statiques + mascot rAF on-demand ([30799ae](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/30799ae7335439fea208812eff45420edc10492c))
- **landing:** différer WebGL shader après premier paint (LCP fix) ([be650b4](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/be650b479a4538fa6fc24158d7453c1d400d7cee))
- **landing:** lazy-load GLBs + fix code splitting + logos WebP ([3525f82](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3525f820057752ca755dc1a5f184b97e1a298da1))
- **landing:** logos WebP 1080px→256px (-88%), scroll 700ms→500ms ([3a5675a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3a5675ad7845b670990a61e8fcfc2bf608a01b24))
- **landing:** opacity 0→0.001 pour LCP + shaders isolés ([2d0b7d1](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2d0b7d1eecd793972d3efa19b538135699067b52))
- **landing:** posters mascottes PNG → WebP + loading lazy ([d5e8219](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/d5e821996601f0928bc484eb08ae2082e9c907c9))
- **landing:** preload motif hero background (LCP fix) ([3a2108b](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/3a2108b6687e528af1c1724786831e0207626b11))
- **tests:** config vitest definitive — happy-dom, css false, timeout 5min ([f7c6898](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/f7c6898a156dcaf7258043f769a10ed8bd0a370a))
- **tests:** happy-dom + setup global APIs manquantes ([e7fa4e3](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/e7fa4e3339c7ff742a6892c06ed6271da1137623))
- **tests:** migrer jsdom vers happy-dom (2-5x plus rapide) ([2cb5890](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/2cb58905854b9c0c285e9ac5086735f5c67a5ab3))
- **tests:** optimiser config vitest pour CI ([7d04e79](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/7d04e798939847b193cb392bf9446c62f67e3eaa))

### Reverts

- **ci:** supprimer dependabot-auto-merge — necessite GitHub Pro ([1c4ad61](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/1c4ad619efd5dba3cd26231eeed3d093fc6b02af))
- **ci:** supprimer dependabot-auto-merge — necessite GitHub Pro ([4c3f22c](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/4c3f22c03abd670147e855f7586860e5f57ee611))
- **ci:** supprimer dependabot-auto-merge — necessite GitHub Pro ([a583e80](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/a583e80bcfdc09d19dd6aad026476a249ba5e240))
- retirer le theme Odin Vivid (dark + light) ([18ac32a](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/commit/18ac32af5b01146f9550a33c83b85b633473ef98))
