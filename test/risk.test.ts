import { describe, it, expect } from 'vitest';
import { scoreRisk } from '../src/core/index.js';
import type { Commit } from '../src/core/index.js';

function commit(partial: Partial<Commit>): Commit {
  return { hash: 'h', shortHash: 'h', author: 'a', date: '2026-01-01T00:00:00Z', subject: 's', body: '', files: [], tags: [], labels: [], ...partial };
}

describe('scoreRisk', () => {
  it('returns low risk for a single small docs change', () => {
    const r = scoreRisk([commit({ subject: 'docs: readme', files: ['README.md'] })]);
    expect(r.level).toBe('low');
    expect(r.score).toBeLessThan(25);
  });

  it('flags breaking changes', () => {
    const r = scoreRisk([commit({ subject: 'feat!: api', labels: ['breaking'], files: ['src/api.ts'] })]);
    const f = r.factors.find((f) => f.kind === 'breaking-label');
    expect(f).toBeDefined();
    expect(f!.score).toBeGreaterThan(0);
  });

  it('raises risk when tests are not touched', () => {
    const r = scoreRisk([commit({ subject: 'feat: a', files: ['src/a.ts'] }), commit({ subject: 'feat: b', files: ['src/b.ts'] })]);
    const f = r.factors.find((f) => f.kind === 'test-signal');
    expect(f!.score).toBe(100);
  });

  it('detects churn on shared files', () => {
    const r = scoreRisk([
      commit({ files: ['src/a.ts', 'src/b.ts'] }),
      commit({ files: ['src/a.ts'] }),
    ]);
    const f = r.factors.find((f) => f.kind === 'churn');
    expect(f!.score).toBe(20);
  });

  it('scales file breadth', () => {
    const files = Array.from({ length: 20 }, (_, i) => `src/f${i}.ts`);
    const r = scoreRisk([commit({ files })]);
    const f = r.factors.find((f) => f.kind === 'file-breadth');
    expect(f!.score).toBe(100);
  });

  it('handles empty input', () => {
    const r = scoreRisk([]);
    expect(r.score).toBe(0);
    expect(r.level).toBe('low');
    expect(r.factors).toEqual([]);
  });
});
