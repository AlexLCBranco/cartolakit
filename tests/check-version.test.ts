// The version check (CLAUDE.md: every app change bumps package.json's version).
import { describe, expect, it } from 'vitest';
import { changesNeedBump, isBumped, versionOf } from '../scripts/check-version';

describe('check-version', () => {
  it('reads a version, and 0.0.0 when the commit before had no package.json', () => {
    expect(versionOf(() => '{"version":"0.1.0"}')).toBe('0.1.0');
    expect(versionOf(() => { throw new Error("fatal: path 'package.json' exists on disk, but not in 'HEAD~1'"); })).toBe('0.0.0');
    expect(isBumped('0.0.0', '0.1.0')).toBe(true);
  });

  it('needs a bump for app files, not for lists, docs, saved data or tests', () => {
    expect(changesNeedBump(['src/App.tsx'])).toBe(true);
    expect(changesNeedBump(['rules/cartola-rules.json'])).toBe(true);
    expect(changesNeedBump(['BUILT.md', 'SETUP.md', 'fixtures/2026/clubes.json', 'tests/x.test.ts', 'e2e/main.spec.ts'])).toBe(false);
  });
});
