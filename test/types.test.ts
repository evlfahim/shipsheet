import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Commit, PullRequest, Issue, ShipSheet } from '../src/core/index.js';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

describe('core types and fixtures', () => {
  it('parses commit fixtures', () => {
    const commits = read('test/fixtures/commits.json') as Commit[];
    expect(commits.length).toBeGreaterThan(0);
    for (const c of commits) {
      expect(c.hash).toMatch(/^[0-9a-f]{40}$/);
      expect(c.shortHash).toBe(c.hash.slice(0, 7));
      expect(c.subject.length).toBeGreaterThan(0);
      expect(Array.isArray(c.files)).toBe(true);
    }
  });

  it('parses PR fixtures and links commits', () => {
    const prs = read('test/fixtures/pull-requests.json') as PullRequest[];
    const commits = read('test/fixtures/commits.json') as Commit[];
    const hashes = new Set(commits.map(c => c.hash));
    for (const pr of prs) {
      expect(['open', 'merged', 'closed']).toContain(pr.state);
      for (const h of pr.commits) expect(hashes.has(h)).toBe(true);
    }
  });

  it('parses issue fixtures and links commits', () => {
    const issues = read('test/fixtures/issues.json') as Issue[];
    const commits = read('test/fixtures/commits.json') as Commit[];
    const hashes = new Set(commits.map(c => c.hash));
    for (const i of issues) {
      expect(['open', 'closed']).toContain(i.state);
      for (const h of i.linkedCommits) expect(hashes.has(h)).toBe(true);
    }
  });

  it('builds a valid ShipSheet shape', () => {
    const sheet: ShipSheet = {
      version: '1.0.0',
      generatedAt: new Date('2026-12-02T00:00:00Z').toISOString(),
      repoPath: '.',
      range: {},
      summary: { whyShip: '', userImpact: '', breakingChanges: [] },
      changes: [],
      risks: { level: 'low', score: 0, factors: [] },
      rollback: { steps: [], notes: [] },
      commits: [],
      pullRequests: [],
      issues: []
    };
    expect(sheet.version).toBe('1.0.0');
  });
});
