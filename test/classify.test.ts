import { describe, it, expect } from 'vitest';
import { classifyCommit, classifyCommits } from '../src/core/index.js';
import type { Commit } from '../src/core/index.js';

const base: Commit = { hash: 'h', shortHash: 'abc1234', author: 'a', date: '2026-01-01T00:00:00Z', subject: '', body: '', files: [], tags: [], labels: [] };

describe('classifyCommit', () => {
  it('classifies conventional commits', () => {
    expect(classifyCommit({ ...base, subject: 'feat: add x' })).toBe('feature');
    expect(classifyCommit({ ...base, subject: 'fix: handle empty' })).toBe('fix');
    expect(classifyCommit({ ...base, subject: 'docs: update readme' })).toBe('docs');
    expect(classifyCommit({ ...base, subject: 'test: add parser test' })).toBe('test');
    expect(classifyCommit({ ...base, subject: 'chore: bump deps' })).toBe('chore');
  });
  it('detects breaking via ! and BREAKING CHANGE', () => {
    expect(classifyCommit({ ...base, subject: 'feat!: drop legacy' })).toBe('breaking');
    expect(classifyCommit({ ...base, subject: 'feat: x', body: 'BREAKING CHANGE: y' })).toBe('breaking');
    expect(classifyCommit({ ...base, subject: 'feat: x', labels: ['breaking'] })).toBe('breaking');
  });
  it('falls back to file patterns', () => {
    expect(classifyCommit({ ...base, subject: 'update', files: ['test/foo.test.ts'] })).toBe('test');
    expect(classifyCommit({ ...base, subject: 'update', files: ['README.md'] })).toBe('docs');
  });
  it('falls back to labels then chore', () => {
    expect(classifyCommit({ ...base, subject: 'update', labels: ['feature'] })).toBe('feature');
    expect(classifyCommit({ ...base, subject: 'update', files: ['src/a.ts'] })).toBe('chore');
  });
});

describe('classifyCommits', () => {
  it('groups by type in canonical order', () => {
    const commits = [
      { ...base, subject: 'chore: a', shortHash: 'aaaaaaa' },
      { ...base, subject: 'feat: b', shortHash: 'bbbbbbb' },
      { ...base, subject: 'feat!: c', shortHash: 'ccccccc' },
    ];
    const groups = classifyCommits(commits);
    expect(groups.map((g) => g.type)).toEqual(['breaking', 'feature', 'chore']);
    expect(groups[1].items[0]).toContain('bbbbbbb');
  });
});
