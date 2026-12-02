import { describe, it, expect } from 'vitest';
import { FixtureAdapter, EmptyAdapter, resolveAdapter } from '../src/core/adapters.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

describe('FixtureAdapter', () => {
  it('loads PRs and issues from fixture dir', () => {
    const a = new FixtureAdapter(fixtures);
    const prs = a.loadPullRequests('.');
    const issues = a.loadIssues('.');
    expect(prs.length).toBeGreaterThan(0);
    expect(issues.length).toBeGreaterThan(0);
    expect(prs[0].number).toBeTypeOf('number');
    expect(issues[0].linkedCommits).toBeInstanceOf(Array);
  });
});

describe('EmptyAdapter', () => {
  it('returns empty lists', () => {
    const a = new EmptyAdapter();
    expect(a.loadPullRequests('.')).toEqual([]);
    expect(a.loadIssues('.')).toEqual([]);
  });
});

describe('resolveAdapter', () => {
  it('prefers fixture dir when provided', () => {
    expect(resolveAdapter({ fixtureDir: fixtures }).name).toBe('fixture');
  });
  it('returns an adapter with a name', () => {
    expect(resolveAdapter({}).name).toBeTruthy();
  });
});
