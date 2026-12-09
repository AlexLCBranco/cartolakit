import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

// Site version: package.json's "version" (bumped with every app change; scripts/check-version.ts enforces it in CI),
// shown bottom-right, plus the commit it was built from and when. All three are in /version.json (no-cache,
// public/_headers).
const git = (cmd: string) => {
  try {
    return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};
const sha = (process.env.GITHUB_SHA || git('rev-parse HEAD')).slice(0, 7);
const dirty = !process.env.GITHUB_SHA && git('status --porcelain') !== '';
const BUILD = { version: (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version, commit: sha ? `${sha}${dirty ? '+' : ''}` : 'dev', builtAt: new Date().toISOString() };

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) });
      },
    },
    {
      // The site is useless without our copy of Cartola's data: refuse to build one that has none.
      name: 'needs-data-copy',
      apply: 'build',
      buildStart() {
        if (!existsSync('public/data/cartola.json')) this.error('public/data/cartola.json is missing: run `npm run snapshot` (live) or `npm run snapshot:fixtures` first');
      },
    },
  ],
  define: { __APP_VERSION__: JSON.stringify(BUILD.version), __APP_COMMIT__: JSON.stringify(BUILD.commit), __BUILT_AT__: JSON.stringify(BUILD.builtAt) },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'], environment: 'jsdom', env: { TZ: 'UTC' } },
});
