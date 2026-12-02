import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import type { PullRequest, Issue } from './types.js';

export interface PRIssueAdapter {
  name: string;
  loadPullRequests(repoPath: string): Promise<PullRequest[]> | PullRequest[];
  loadIssues(repoPath: string): Promise<Issue[]> | Issue[];
}

/** Loads PRs/issues from local JSON fixture files (defaults to test/fixtures). */
export class FixtureAdapter implements PRIssueAdapter {
  name = 'fixture';
  constructor(private readonly dir: string) {}

  loadPullRequests(): PullRequest[] {
    return JSON.parse(readFileSync(`${this.dir}/pull-requests.json`, 'utf8')) as PullRequest[];
  }
  loadIssues(): Issue[] {
    return JSON.parse(readFileSync(`${this.dir}/issues.json`, 'utf8')) as Issue[];
  }
}

/** Optional adapter using the `gh` CLI (GitHub). Falls back gracefully if gh is missing. */
export class GhCliAdapter implements PRIssueAdapter {
  name = 'gh';
  constructor(private readonly repo?: string) {}

  private gh(args: string[]): string {
    const full = this.repo ? [...args, '--repo', this.repo] : args;
    return execFileSync('gh', full, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  }

  loadPullRequests(): PullRequest[] {
    const raw = this.gh(['pr', 'list', '--state', 'all', '--limit', '100', '--json', 'number,title,state,author,labels,url,mergedAt,commits']);
    const rows = JSON.parse(raw) as any[];
    return rows.map((r) => ({
      id: `pr-${r.number}`,
      number: r.number,
      title: r.title,
      state: r.state.toLowerCase() as PullRequest['state'],
      author: r.author?.login ?? '',
      labels: (r.labels ?? []).map((l: any) => l.name ?? String(l)),
      url: r.url,
      mergedAt: r.mergedAt ?? undefined,
      commits: (r.commits ?? []).map((c: any) => c.oid ?? c.abbreviatedOid ?? '').filter(Boolean),
    }));
  }

  loadIssues(): Issue[] {
    const raw = this.gh(['issue', 'list', '--state', 'all', '--limit', '100', '--json', 'number,title,state,labels,url']);
    const rows = JSON.parse(raw) as any[];
    return rows.map((r) => ({
      id: `issue-${r.number}`,
      number: r.number,
      title: r.title,
      state: r.state.toLowerCase() as Issue['state'],
      labels: (r.labels ?? []).map((l: any) => l.name ?? String(l)),
      url: r.url,
      linkedCommits: [],
    }));
  }
}

/** No-op adapter: returns empty lists (offline default). */
export class EmptyAdapter implements PRIssueAdapter {
  name = 'empty';
  loadPullRequests(): PullRequest[] { return []; }
  loadIssues(): Issue[] { return []; }
}

/** Pick an adapter: gh CLI if available, else fixture dir, else empty. */
export function resolveAdapter(opts: { fixtureDir?: string; repo?: string } = {}): PRIssueAdapter {
  if (opts.fixtureDir) return new FixtureAdapter(opts.fixtureDir);
  try {
    execFileSync('gh', ['pr', 'list', '--state', 'all', '--limit', '1'], { stdio: 'ignore' });
    return new GhCliAdapter(opts.repo);
  } catch {
    return new EmptyAdapter();
  }
}
