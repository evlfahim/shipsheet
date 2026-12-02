"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmptyAdapter = exports.GhCliAdapter = exports.FixtureAdapter = void 0;
exports.resolveAdapter = resolveAdapter;
const node_fs_1 = require("node:fs");
const node_child_process_1 = require("node:child_process");
/** Loads PRs/issues from local JSON fixture files (defaults to test/fixtures). */
class FixtureAdapter {
    dir;
    name = 'fixture';
    constructor(dir) {
        this.dir = dir;
    }
    loadPullRequests() {
        return JSON.parse((0, node_fs_1.readFileSync)(`${this.dir}/pull-requests.json`, 'utf8'));
    }
    loadIssues() {
        return JSON.parse((0, node_fs_1.readFileSync)(`${this.dir}/issues.json`, 'utf8'));
    }
}
exports.FixtureAdapter = FixtureAdapter;
/** Optional adapter using the `gh` CLI (GitHub). Falls back gracefully if gh is missing. */
class GhCliAdapter {
    repo;
    name = 'gh';
    constructor(repo) {
        this.repo = repo;
    }
    gh(args) {
        const full = this.repo ? [...args, '--repo', this.repo] : args;
        return (0, node_child_process_1.execFileSync)('gh', full, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    }
    loadPullRequests() {
        const raw = this.gh(['pr', 'list', '--state', 'all', '--limit', '100', '--json', 'number,title,state,author,labels,url,mergedAt,commits']);
        const rows = JSON.parse(raw);
        return rows.map((r) => ({
            id: `pr-${r.number}`,
            number: r.number,
            title: r.title,
            state: r.state.toLowerCase(),
            author: r.author?.login ?? '',
            labels: (r.labels ?? []).map((l) => l.name ?? String(l)),
            url: r.url,
            mergedAt: r.mergedAt ?? undefined,
            commits: (r.commits ?? []).map((c) => c.oid ?? c.abbreviatedOid ?? '').filter(Boolean),
        }));
    }
    loadIssues() {
        const raw = this.gh(['issue', 'list', '--state', 'all', '--limit', '100', '--json', 'number,title,state,labels,url']);
        const rows = JSON.parse(raw);
        return rows.map((r) => ({
            id: `issue-${r.number}`,
            number: r.number,
            title: r.title,
            state: r.state.toLowerCase(),
            labels: (r.labels ?? []).map((l) => l.name ?? String(l)),
            url: r.url,
            linkedCommits: [],
        }));
    }
}
exports.GhCliAdapter = GhCliAdapter;
/** No-op adapter: returns empty lists (offline default). */
class EmptyAdapter {
    name = 'empty';
    loadPullRequests() { return []; }
    loadIssues() { return []; }
}
exports.EmptyAdapter = EmptyAdapter;
/** Pick an adapter: gh CLI if available, else fixture dir, else empty. */
function resolveAdapter(opts = {}) {
    if (opts.fixtureDir)
        return new FixtureAdapter(opts.fixtureDir);
    try {
        (0, node_child_process_1.execFileSync)('gh', ['pr', 'list', '--state', 'all', '--limit', '1'], { stdio: 'ignore' });
        return new GhCliAdapter(opts.repo);
    }
    catch {
        return new EmptyAdapter();
    }
}
