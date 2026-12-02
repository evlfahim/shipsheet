import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadGitHistory, loadTags, filterCommitsByRange } from '../core/git.js';
import { resolveAdapter } from '../core/adapters.js';
import { buildShipSheet } from '../core/generate.js';
import { renderHtml, renderMarkdown } from '../core/render.js';
import type { Commit, PullRequest, Issue, ShipSheet, ShipSheetOptions } from '../core/types.js';

export type ShipSheetRenderFormat = 'html' | 'markdown' | 'json';

export interface ShipSheetPluginOptions extends ShipSheetOptions {
  fixtureDir?: string;
  generatedAt?: string;
}

/** Plugin-ready core API: init, generate, render. */
export interface ShipSheetPlugin {
  init(repoPath: string): Promise<void> | void;
  generate(options?: ShipSheetPluginOptions): Promise<ShipSheet>;
  render(format: ShipSheetRenderFormat, sheet?: ShipSheet): string;
}

function loadFixtureCommits(fixtureDir: string): Commit[] {
  return JSON.parse(readFileSync(`${fixtureDir}/commits.json`, 'utf8')) as Commit[];
}

export function createShipSheetPlugin(defaults: ShipSheetPluginOptions = {}): ShipSheetPlugin {
  let repoPath = resolve(defaults.repoPath ?? '.');
  let lastSheet: ShipSheet | undefined;

  async function generate(options: ShipSheetPluginOptions = {}): Promise<ShipSheet> {
    const opts = { ...defaults, ...options };
    const repo = resolve(opts.repoPath ?? repoPath);
    let commits: Commit[];
    let tags: string[];
    if (opts.fixtureDir) {
      commits = filterCommitsByRange(loadFixtureCommits(opts.fixtureDir), opts.from, opts.to);
      tags = [...new Set(commits.flatMap((c) => c.tags))];
    } else {
      commits = loadGitHistory(repo, { from: opts.from, to: opts.to });
      tags = loadTags(repo);
    }
    const adapter = resolveAdapter({ fixtureDir: opts.fixtureDir, repo });
    const pullRequests: PullRequest[] = await adapter.loadPullRequests(repo);
    const issues: Issue[] = await adapter.loadIssues(repo);
    const sheet = buildShipSheet(commits, pullRequests, issues, {
      repoPath: repo,
      from: opts.from,
      to: opts.to,
      tags,
      generatedAt: opts.generatedAt ?? new Date().toISOString(),
      version: opts.version,
      repoName: opts.repoName,
    });
    lastSheet = sheet;
    return sheet;
  }

  return {
    init(path: string) {
      repoPath = resolve(path);
    },
    generate,
    render(format, sheet) {
      const s = sheet ?? lastSheet;
      if (!s) throw new Error('render() requires a sheet; call generate() first and pass the result');
      if (format === 'html') return renderHtml(s);
      if (format === 'markdown') return renderMarkdown(s);
      return JSON.stringify(s, null, 2) + '\n';
    },
  };
}
