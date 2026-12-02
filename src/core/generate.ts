import { basename } from 'node:path';
import type { Commit, Issue, PullRequest, ShipSheet, ShipSheetOptions } from './types.js';
import { classifyCommits } from './classify.js';
import { scoreRisk } from './risk.js';
import { generateRollback } from './rollback.js';

function whyShip(changes: { type: string; items: string[] }[]): string {
  const parts: string[] = [];
  for (const c of changes) {
    if (c.type === 'breaking') parts.push(`${c.items.length} breaking change${c.items.length === 1 ? '' : 's'}`);
    else if (c.type === 'feature') parts.push(`${c.items.length} feature${c.items.length === 1 ? '' : 's'}`);
    else if (c.type === 'fix') parts.push(`${c.items.length} fix${c.items.length === 1 ? '' : 'es'}`);
  }
  if (!parts.length) return 'No substantive changes detected; review before shipping.';
  return `Ship ${parts.join(', ')}.`;
}

function userImpact(changes: { type: string; items: string[] }[], commits: Commit[]): string {
  const features = changes.find((c) => c.type === 'feature');
  const fixes = changes.find((c) => c.type === 'fix');
  const bits: string[] = [];
  if (features) bits.push(`New capability: ${features.items[0]}`);
  if (fixes) bits.push(`Reliability: ${fixes.items[0]}`);
  if (!bits.length) return `${commits.length} commit${commits.length === 1 ? '' : 's'} with no user-facing changes.`;
  return bits.join(' ');
}

/** Build a deterministic ShipSheet from loaded data. */
export function buildShipSheet(
  commits: Commit[],
  pullRequests: PullRequest[],
  issues: Issue[],
  opts: ShipSheetOptions & { generatedAt?: string; tags?: string[] } = {},
): ShipSheet {
  const changes = classifyCommits(commits);
  const risks = scoreRisk(commits);
  const tags = opts.tags ?? [...new Set(commits.flatMap((c) => c.tags))];
  const rollback = generateRollback(commits, tags);
  const breakingChanges = changes.find((c) => c.type === 'breaking')?.items ?? [];
  const repoPath = opts.repoPath ?? '';
  const repoName = opts.repoName ?? (repoPath ? basename(repoPath.replace(/[\\/]+$/, '')) : '');
  const version = opts.version ?? tags[0] ?? 'unreleased';
  const generatedAt = opts.generatedAt ?? new Date().toISOString();
  return {
    version,
    generatedAt,
    repoPath,
    repoName,
    range: { from: opts.from, to: opts.to },
    summary: {
      whyShip: whyShip(changes),
      userImpact: userImpact(changes, commits),
      breakingChanges,
    },
    changes,
    risks,
    rollback,
    commits,
    pullRequests,
    issues,
  };
}
