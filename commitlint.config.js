// Per AgDR-0014 (Conventional Commits v1.0.0) + AgDR-0013 (bot allowlist).
export default {
  extends: ['@commitlint/config-conventional'],
  ignores: [
    (msg) => /^(chore|build)\(deps\)/.test(msg), // Renovate / Dependabot dependency bumps
    (msg) => /^Merge (pull request|branch|tag)/.test(msg), // VCS merge commits
    (msg) => /^Revert /.test(msg), // git revert auto-messages
  ],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'subject-case': [2, 'never', ['sentence-case', 'start-case', 'pascal-case', 'upper-case']],
    'header-max-length': [2, 'always', 100],
  },
};
