// Canonical dependency-cruiser config — wires the boundary rules required by
// AgDR-0067 (NestJS flat feature modules + service layer), AgDR-0046 (frontend
// scenes pattern), and AgDR-0023 (eslint-plugin-boundaries + dependency-cruiser
// as the dependency boundary enforcement stack).
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'No cyclic dependencies — universal invariant.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'Orphaned modules (no other module depends on them) likely indicate dead code.',
      from: {
        orphan: true,
        pathNot: [
          '\\.config\\.(ts|js|mjs|cjs)$',
          '\\.(test|spec)\\.(ts|tsx|js|jsx)$',
          'src/main\\.ts$',
        ],
      },
      to: {},
    },
    // AgDR-0067 — NestJS flat-feature: controllers may depend on services,
    // never on other controllers or directly on Prisma client.
    {
      name: 'no-controller-to-controller',
      severity: 'error',
      comment: 'AgDR-0067 — controllers cannot import controllers from other features.',
      from: { path: '\\.controller\\.ts$' },
      to: { path: '\\.controller\\.ts$' },
    },
    {
      name: 'no-controller-to-prisma',
      severity: 'error',
      comment:
        'AgDR-0067 — controllers cannot import the Prisma client directly (go through a service).',
      from: { path: '\\.controller\\.ts$' },
      to: { path: '@prisma/client' },
    },
    {
      // AgDR-0067 module-boundary fitness function. A controller depends on its
      // OWN module's service; importing ANOTHER feature module's service directly
      // is forbidden — use that module's exported service via Nest imports/exports,
      // or a domain event. Shared infra (common/**, prisma/**) is not under
      // modules/ so it is exempt by construction (the $1 back-reference excludes
      // the same module's services).
      name: 'no-controller-to-cross-feature-service',
      severity: 'error',
      comment:
        'AgDR-0067 — a controller may import its own module service, never another feature module service directly.',
      from: { path: '^apps/api/src/modules/([^/]+)/.*\\.controller\\.ts$' },
      to: {
        path: '^apps/api/src/modules/([^/]+)/.*\\.service\\.ts$',
        pathNot: '^apps/api/src/modules/$1/',
      },
    },
    // AgDR-0046 — frontend scenes pattern: scenes never import each other.
    {
      name: 'no-scene-to-scene',
      severity: 'error',
      comment: 'AgDR-0046 — scenes are leaf-level — they may not import other scenes.',
      from: { path: '^apps/web/src/scenes/([^/]+)/' },
      to: { path: '^apps/web/src/scenes/([^/]+)/', pathNot: '^apps/web/src/scenes/$1/' },
    },
    // AgDR-0023 — apps cannot import each other directly.
    {
      name: 'no-app-to-app',
      severity: 'error',
      comment:
        'AgDR-0023 — cross-app imports must go through a workspace package, not the app source tree.',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/([^/]+)/', pathNot: '^apps/$1/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Skip tests/specs, generated code, and build outputs. Generated trees (e.g.
    // a Prisma client emitted to a custom `src/generated/` output) and compiled
    // outputs (dist/build/coverage) are not authored source and routinely contain
    // intra-module cycles that no-circular would flag — they are not subject to
    // the architecture rules. Mirrors the node_modules exclusion
    // (dependency-cruiser options-reference: options.exclude.path).
    exclude: {
      path: '(\\.test|\\.spec)\\.(ts|tsx|js|jsx)$|(^|/)(generated|dist|build|coverage|storybook-static)/',
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    reporterOptions: {
      dot: { collapsePattern: 'node_modules/(?:@[^/]+/[^/]+|[^/]+)' },
    },
  },
};
