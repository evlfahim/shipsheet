"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createShipSheetPlugin = createShipSheetPlugin;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const git_js_1 = require("../core/git.js");
const adapters_js_1 = require("../core/adapters.js");
const generate_js_1 = require("../core/generate.js");
const render_js_1 = require("../core/render.js");
function loadFixtureCommits(fixtureDir) {
    return JSON.parse((0, node_fs_1.readFileSync)(`${fixtureDir}/commits.json`, 'utf8'));
}
function createShipSheetPlugin(defaults = {}) {
    let repoPath = (0, node_path_1.resolve)(defaults.repoPath ?? '.');
    let lastSheet;
    async function generate(options = {}) {
        const opts = { ...defaults, ...options };
        const repo = (0, node_path_1.resolve)(opts.repoPath ?? repoPath);
        let commits;
        let tags;
        if (opts.fixtureDir) {
            commits = loadFixtureCommits(opts.fixtureDir);
            tags = [...new Set(commits.flatMap((c) => c.tags))];
        }
        else {
            commits = (0, git_js_1.loadGitHistory)(repo, { from: opts.from, to: opts.to });
            tags = (0, git_js_1.loadTags)(repo);
        }
        const adapter = (0, adapters_js_1.resolveAdapter)({ fixtureDir: opts.fixtureDir, repo });
        const pullRequests = await adapter.loadPullRequests(repo);
        const issues = await adapter.loadIssues(repo);
        const sheet = (0, generate_js_1.buildShipSheet)(commits, pullRequests, issues, {
            repoPath: repo,
            from: opts.from,
            to: opts.to,
            tags,
            generatedAt: opts.generatedAt,
        });
        lastSheet = sheet;
        return sheet;
    }
    return {
        init(path) {
            repoPath = (0, node_path_1.resolve)(path);
        },
        generate,
        render(format, sheet) {
            const s = sheet ?? lastSheet;
            if (!s)
                throw new Error('render() requires a sheet; call generate() first and pass the result');
            if (format === 'html')
                return (0, render_js_1.renderHtml)(s);
            if (format === 'markdown')
                return (0, render_js_1.renderMarkdown)(s);
            return JSON.stringify(s, null, 2) + '\n';
        },
    };
}
