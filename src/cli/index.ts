#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGitHistory, loadTags, filterCommitsByRange } from '../core/git.js';
import { resolveAdapter } from '../core/adapters.js';
import { buildShipSheet } from '../core/generate.js';
import { renderMarkdown, renderHtml } from '../core/render.js';
import { startPreviewServer } from '../web/server.js';
import type { Commit, PullRequest, Issue } from '../core/types.js';

interface CliArgs {
  command?: string;
  repo: string;
  out?: string;
  format: 'html' | 'markdown' | 'json';
  from?: string;
  to?: string;
  fixtureDir?: string;
  json?: string;
  port?: number;
  host?: string;
  help: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { repo: '.', format: 'html', help: false };
  const rest = [...argv];
  if (rest[0] && !rest[0].startsWith('-')) args.command = rest.shift();
  while (rest.length) {
    const a = rest.shift()!;
    const next = () => {
      const v = rest.shift();
      if (v === undefined) throw new Error(`Missing value for ${a}`);
      return v;
    };
    switch (a) {
      case '--repo': args.repo = next(); break;
      case '--out': args.out = next(); break;
      case '--format': {
        const v = next();
        if (v !== 'html' && v !== 'markdown' && v !== 'json') throw new Error(`Unknown format: ${v}`);
        args.format = v; break;
      }
      case '--from': args.from = next(); break;
      case '--to': args.to = next(); break;
      case '--fixture-dir': args.fixtureDir = next(); break;
      case '--json': args.json = next(); break;
      case '--port': args.port = Number(next()); break;
      case '--host': args.host = next(); break;
      case '--help': case '-h': args.help = true; break;
      default: throw new Error(`Unknown argument: ${a}`);
    }
  }
  return args;
}

const USAGE = `shipsheet — local-first release sheet generator

Usage:
  shipsheet generate [--repo <path>] [--out <file>] [--format html|markdown|json]
                     [--from <ref>] [--to <ref>] [--fixture-dir <dir>]
  shipsheet preview [--json <file>] [--port <n>] [--host <addr>]

Options:
  --repo          Repository path (default: .)
  --out           Output file (default: dist/ship-note.<ext>)
  --format        html (default) | markdown | json
  --from/--to     Commit range (default: full history)
  --fixture-dir   Load PRs/issues from local JSON fixtures instead of gh/empty
  -h, --help      Show this help

Preview options:
  --json          Generated ShipSheet JSON (default: dist/ship-note.json)
  --port          Port (default: 4173)
  --host          Host (default: 127.0.0.1)
`;

const GENERATE_HELP = `shipsheet generate — build a one-page ship note from a repo

Usage:
  shipsheet generate [--repo <path>] [--out <file>] [--format html|markdown|json]
                     [--from <ref>] [--to <ref>] [--fixture-dir <dir>]

Options:
  --repo          Repository path (default: .)
  --out           Output file (default: dist/ship-note.<ext>)
  --format        html (default) | markdown | json
  --from          Start of commit range (exclusive; hash, tag or ISO date)
  --to            End of commit range (inclusive; hash, tag or ISO date)
  --fixture-dir   Load commits/PRs/issues from local JSON fixtures instead of git/gh
  -h, --help      Show this help

Examples:
  shipsheet generate --repo . --out dist/ship-note.html
  shipsheet generate --fixture-dir test/fixtures --format markdown
  shipsheet generate --from v1.0.0 --to HEAD --format json
`;

const PREVIEW_HELP = `shipsheet preview — serve a generated ship note locally

Usage:
  shipsheet preview [--json <file>] [--port <n>] [--host <addr>]

Options:
  --json          Generated ShipSheet JSON (default: dist/ship-note.json)
  --port          Port (default: 4173)
  --host          Host (default: 127.0.0.1)
  -h, --help      Show this help
`;

function defaultOut(format: string): string {
  const ext = format === 'markdown' ? 'md' : format;
  return `dist/ship-note.${ext}`;
}

function loadFixtureCommits(fixtureDir: string): Commit[] {
  const raw = readFileSync(resolve(fixtureDir, 'commits.json'), 'utf8');
  return JSON.parse(raw) as Commit[];
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.help && args.command === 'generate') {
    process.stdout.write(GENERATE_HELP);
    process.exit(0);
  }
  if (args.help && args.command === 'preview') {
    process.stdout.write(PREVIEW_HELP);
    process.exit(0);
  }
  if (args.help || !args.command || args.command === 'help') {
    process.stdout.write(USAGE);
    process.exit(args.command ? 0 : 1);
  }
  if (args.command === 'preview') {
    const jsonPath = args.json ?? 'dist/ship-note.json';
    const { url } = await startPreviewServer({ jsonPath, port: args.port, host: args.host });
    process.stdout.write(`Preview serving ${jsonPath} at ${url}\n`);
    process.stdout.write('Press Ctrl+C to stop.\n');
    await new Promise(() => {});
    return;
  }
  if (args.command !== 'generate') throw new Error(`Unknown command: ${args.command}`);

  const repoPath = resolve(args.repo);
  let commits: Commit[];
  let tags: string[];
  if (args.fixtureDir) {
    commits = filterCommitsByRange(loadFixtureCommits(args.fixtureDir), args.from, args.to);
    tags = [...new Set(commits.flatMap((c) => c.tags))];
  } else {
    commits = loadGitHistory(repoPath, { from: args.from, to: args.to });
    tags = loadTags(repoPath);
  }

  const adapter = resolveAdapter({ fixtureDir: args.fixtureDir, repo: repoPath });
  const pullRequests: PullRequest[] = await adapter.loadPullRequests(repoPath);
  const issues: Issue[] = await adapter.loadIssues(repoPath);

  const sheet = buildShipSheet(commits, pullRequests, issues, {
    repoPath,
    from: args.from,
    to: args.to,
    tags,
  });

  const out = args.out ?? defaultOut(args.format);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  if (args.format === 'json') writeFileSync(out, JSON.stringify(sheet, null, 2) + '\n');
  else if (args.format === 'markdown') writeFileSync(out, renderMarkdown(sheet));
  else writeFileSync(out, renderHtml(sheet));

  process.stdout.write(`Wrote ${out} (${args.format}, ${commits.length} commits, risk ${sheet.risks.score}/100)\n`);
}

main().catch((err) => {
  process.stderr.write(`shipsheet: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
