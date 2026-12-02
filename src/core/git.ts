import { execFileSync } from 'node:child_process';
import type { Commit } from './types.js';

const FIELD_SEP = '\x1f';
const RECORD_SEP = '\x1e';

/** Parse raw `git log` output (see LOG_FORMAT) into Commit objects (files/tags/labels left empty). */
export function parseGitLog(raw: string): Commit[] {
  const commits: Commit[] = [];
  for (const record of raw.split(RECORD_SEP)) {
    const trimmed = record.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(FIELD_SEP);
    if (parts.length < 5) continue;
    const [hash, shortHash, author, date, subject, ...bodyParts] = parts;
    const body = bodyParts.join(FIELD_SEP).trim();
    commits.push({
      hash: hash.trim(),
      shortHash: shortHash.trim(),
      author: author.trim(),
      date: date.trim(),
      subject: subject.trim(),
      body,
      files: [],
      tags: [],
      labels: [],
    });
  }
  return commits;
}

/** Parse `git tag` output (one tag per line). */
export function parseTags(raw: string): string[] {
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export const LOG_FORMAT = `%H${FIELD_SEP}%h${FIELD_SEP}%an${FIELD_SEP}%aI${FIELD_SEP}%s${FIELD_SEP}%b${RECORD_SEP}`;

function git(repoPath: string, args: string[]): string {
  return execFileSync('git', ['-C', repoPath, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function filesFor(repoPath: string, hash: string): string[] {
  const out = git(repoPath, ['show', '--pretty=format:', '--name-only', hash]);
  return out.split('\n').map((l) => l.trim()).filter(Boolean);
}

function tagsFor(repoPath: string, hash: string): string[] {
  const out = git(repoPath, ['tag', '--points-at', hash]);
  return parseTags(out);
}

function findCommitIndex(commits: Commit[], ref: string): number {
  return commits.findIndex((c) => c.hash === ref || c.shortHash === ref || c.tags.includes(ref));
}

/**
 * Filter commits (newest-first) by a from/to range. Refs may be full/short hashes,
 * tags or ISO dates. `from` is exclusive (commits newer than it), `to` is inclusive
 * (commits older than or equal to it).
 */
export function filterCommitsByRange(commits: Commit[], from?: string, to?: string): Commit[] {
  let start = 0;
  let end = commits.length;
  if (from) {
    const idx = findCommitIndex(commits, from);
    if (idx >= 0) end = idx;
    else {
      const d = Date.parse(from);
      if (Number.isNaN(d)) throw new Error(`--from ref not found in commits: ${from}`);
      const idx2 = commits.findIndex((c) => Date.parse(c.date) <= d);
      end = idx2 >= 0 ? idx2 : commits.length;
    }
  }
  if (to) {
    const idx = findCommitIndex(commits, to);
    if (idx >= 0) start = idx;
    else {
      const d = Date.parse(to);
      if (Number.isNaN(d)) throw new Error(`--to ref not found in commits: ${to}`);
      const idx2 = commits.findIndex((c) => Date.parse(c.date) > d);
      start = idx2 >= 0 ? idx2 : 0;
    }
  }
  return commits.slice(start, end);
}

/** Load commits for a repo (optionally within from..to range). */
export function loadGitHistory(repoPath: string, opts: { from?: string; to?: string } = {}): Commit[] {
  const range = opts.from && opts.to ? `${opts.from}..${opts.to}` : opts.from ? `${opts.from}..HEAD` : opts.to ? `${opts.to}` : undefined;
  const args = ['log', `--format=${LOG_FORMAT}`];
  if (range) args.push(range);
  const raw = git(repoPath, args);
  const commits = parseGitLog(raw);
  for (const c of commits) {
    c.files = filesFor(repoPath, c.hash);
    c.tags = tagsFor(repoPath, c.hash);
  }
  return commits;
}

/** List all tags in the repo. */
export function loadTags(repoPath: string): string[] {
  return parseTags(git(repoPath, ['tag', '--sort=-creatordate']));
}
