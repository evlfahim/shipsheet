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

/** Load commits for a repo (optionally within from..to range). */
export function loadGitHistory(repoPath: string, opts: { from?: string; to?: string } = {}): Commit[] {
  const range = opts.from && opts.to ? `${opts.from}..${opts.to}` : opts.to ? `${opts.to}` : undefined;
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
