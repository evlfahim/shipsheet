import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseGitLog, parseTags, loadGitHistory, loadTags, LOG_FORMAT } from '../src/core/git.js';

const FIELD_SEP = '\x1f';
const RECORD_SEP = '\x1e';

describe('parseGitLog', () => {
  it('parses records with subject and body', () => {
    const raw = `${'a'.repeat(40)}${FIELD_SEP}a1b2c3d${FIELD_SEP}Ada${FIELD_SEP}2026-11-28T10:00:00+00:00${FIELD_SEP}feat: x${FIELD_SEP}line1\nline2${RECORD_SEP}`;
    const commits = parseGitLog(raw);
    expect(commits).toHaveLength(1);
    expect(commits[0].shortHash).toBe('a1b2c3d');
    expect(commits[0].subject).toBe('feat: x');
    expect(commits[0].body).toBe('line1\nline2');
  });

  it('skips empty records', () => {
    expect(parseGitLog('')).toEqual([]);
    expect(parseGitLog(`${RECORD_SEP}${RECORD_SEP}`)).toEqual([]);
  });
});

describe('parseTags', () => {
  it('parses one tag per line', () => {
    expect(parseTags('v1.0.0\nv1.1.0\n\n')).toEqual(['v1.0.0', 'v1.1.0']);
  });
});

describe('loadGitHistory (temp repo)', () => {
  let repo: string;
  beforeAll(() => {
    repo = mkdtempSync(join(tmpdir(), 'shipsheet-git-'));
    const g = (args: string[]) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
    g(['init']);
    g(['config', 'user.email', 'test@example.com']);
    g(['config', 'user.name', 'Test']);
    g(['config', 'commit.gpgsign', 'false']);
    const { writeFileSync } = require('node:fs') as typeof import('node:fs');
    writeFileSync(join(repo, 'a.txt'), 'one\n');
    g(['add', 'a.txt']);
    g(['commit', '-m', 'feat: add a']);
    g(['tag', 'v1.0.0']);
    writeFileSync(join(repo, 'b.txt'), 'two\n');
    g(['add', 'b.txt']);
    g(['commit', '-m', 'fix: add b']);
  });
  afterAll(() => rmSync(repo, { recursive: true, force: true }));

  it('loads commits with files and tags', () => {
    const commits = loadGitHistory(repo);
    expect(commits).toHaveLength(2);
    expect(commits[0].subject).toBe('fix: add b');
    expect(commits[0].files).toEqual(['b.txt']);
    expect(commits[1].subject).toBe('feat: add a');
    expect(commits[1].files).toEqual(['a.txt']);
    expect(commits[1].tags).toEqual(['v1.0.0']);
  });

  it('loads tags', () => {
    expect(loadTags(repo)).toEqual(['v1.0.0']);
  });
});

describe('range filtering', () => {
  it('filters fixture commits by from/to', async () => {
    const { filterCommitsByRange } = await import('../src/core/git.js');
    const commits = [
      { hash: 'h4', shortHash: 'h4', author: 'a', date: '2026-11-28', subject: 's4', body: '', files: [], tags: [], labels: [] },
      { hash: 'h3', shortHash: 'h3', author: 'a', date: '2026-11-27', subject: 's3', body: '', files: [], tags: [], labels: [] },
      { hash: 'h2', shortHash: 'h2', author: 'a', date: '2026-11-26', subject: 's2', body: '', files: [], tags: ['v1.0.0'], labels: [] },
      { hash: 'h1', shortHash: 'h1', author: 'a', date: '2026-11-25', subject: 's1', body: '', files: [], tags: [], labels: [] },
    ];
    expect(filterCommitsByRange(commits, 'h3').map((c) => c.hash)).toEqual(['h4']);
    expect(filterCommitsByRange(commits, 'h1', 'h3').map((c) => c.hash)).toEqual(['h3', 'h2']);
    expect(filterCommitsByRange(commits, undefined, 'h2').map((c) => c.hash)).toEqual(['h2', 'h1']);
    expect(filterCommitsByRange(commits, 'v1.0.0').map((c) => c.hash)).toEqual(['h4', 'h3']);
  });
});
