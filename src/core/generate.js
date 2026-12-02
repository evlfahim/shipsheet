"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildShipSheet = buildShipSheet;
const classify_js_1 = require("./classify.js");
const risk_js_1 = require("./risk.js");
const rollback_js_1 = require("./rollback.js");
function whyShip(changes) {
    const parts = [];
    for (const c of changes) {
        if (c.type === 'breaking')
            parts.push(`${c.items.length} breaking change${c.items.length === 1 ? '' : 's'}`);
        else if (c.type === 'feature')
            parts.push(`${c.items.length} feature${c.items.length === 1 ? '' : 's'}`);
        else if (c.type === 'fix')
            parts.push(`${c.items.length} fix${c.items.length === 1 ? '' : 'es'}`);
    }
    if (!parts.length)
        return 'No substantive changes detected; review before shipping.';
    return `Ship ${parts.join(', ')}.`;
}
function userImpact(changes, commits) {
    const features = changes.find((c) => c.type === 'feature');
    const fixes = changes.find((c) => c.type === 'fix');
    const bits = [];
    if (features)
        bits.push(`New capability: ${features.items[0]}`);
    if (fixes)
        bits.push(`Reliability: ${fixes.items[0]}`);
    if (!bits.length)
        return `${commits.length} commit${commits.length === 1 ? '' : 's'} with no user-facing changes.`;
    return bits.join(' ');
}
/** Build a deterministic ShipSheet from loaded data. */
function buildShipSheet(commits, pullRequests, issues, opts = {}) {
    const changes = (0, classify_js_1.classifyCommits)(commits);
    const risks = (0, risk_js_1.scoreRisk)(commits);
    const tags = opts.tags ?? [...new Set(commits.flatMap((c) => c.tags))];
    const rollback = (0, rollback_js_1.generateRollback)(commits, tags);
    const breakingChanges = changes.find((c) => c.type === 'breaking')?.items ?? [];
    return {
        version: '1',
        generatedAt: opts.generatedAt ?? commits[0]?.date ?? new Date(0).toISOString(),
        repoPath: opts.repoPath ?? '',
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
