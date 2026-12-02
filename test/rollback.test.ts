import { describe, it, expect } from 'vitest';
import { generateRollback } from '../src/core/index.js';
import type { Commit } from '../src/core/index.js';

function commit(partial: Partial<Commit>): Commit {
  return { hash: 'h', shortHash: 'h', author: 'a', date: '2026-01-01', subject: 's', body: '', files: [], tags: [], labels: [], ...partial };
}

describe('generateRollback', () => {
  it('uses latest tag as rollback target', () => {
    const r = generateRollback([commit({ files: ['src/a.ts'] })], ['v1.2.0', 'v1.1.0']);
    expect(r.targetTag).toBe('v1.2.0');
    expect(r.steps[0].action).toContain('v1.2.0');
  });

  it('adds migration step for migration files', () => {
    const r = generateRollback([commit({ files: ['db/migrations/001_init.sql'] })], []);
    expect(r.steps.some((s) => s.action.includes('migration'))).toBe(true);
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it('adds config restore step for config files', () => {
    const r = generateRollback([commit({ files: ['package.json', 'config/app.yaml'] })], []);
    expect(r.steps.some((s) => s.action.includes('configuration'))).toBe(true);
  });

  it('adds feature-flag step for flag files or flag-mentioning commits', () => {
    const r = generateRollback([commit({ subject: 'Add feature flag for new checkout', files: ['src/flags/checkout.ts'] })], []);
    expect(r.steps.some((s) => s.action.includes('feature flags'))).toBe(true);
  });

  it('falls back to redeploy step when nothing detected', () => {
    const r = generateRollback([commit({ files: ['src/index.ts'] })], []);
    expect(r.steps).toHaveLength(1);
    expect(r.steps[0].action).toContain('Redeploy');
  });

  it('orders steps sequentially', () => {
    const r = generateRollback(
      [commit({ files: ['db/migrations/002.sql', 'package.json', 'flags/x.ts'] })],
      ['v2.0.0'],
    );
    expect(r.steps.map((s) => s.order)).toEqual(r.steps.map((_, i) => i + 1));
  });
});
