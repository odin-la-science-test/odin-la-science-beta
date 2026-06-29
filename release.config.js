// Semantic-release configuration (AgDR-0108).
// Plugin chain order per semantic-release plugin-list docs:
// commit-analyzer → release-notes-generator → changelog → git → gitea.
// Forgejo via Gitea 1.22 API compatibility per AgDR-0012.

export default {
  branches: ['main'],
  repositoryUrl: 'https://forgejo.odinlascience.fr/Odin-La-Science/OLS.git',
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    ['@semantic-release/changelog', { changelogFile: 'CHANGELOG.md' }],
    [
      '@semantic-release/git',
      {
        assets: ['CHANGELOG.md', 'package.json'],
        // Notes live in CHANGELOG.md (asset committed by this plugin). Keep the
        // commit message short — including `${nextRelease.notes}` in `git commit
        // -m` triggers POSIX E2BIG ("Argument list too long") on the first run
        // of a repo with substantial history (the rendered template inlines
        // every commit since the beginning).
        message: 'chore(release): ${nextRelease.version} [skip ci]',
      },
    ],
    ['@saithodev/semantic-release-gitea', { giteaUrl: 'https://forgejo.odinlascience.fr' }],
  ],
};
