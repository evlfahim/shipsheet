"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoreRisk = scoreRisk;
const classify_js_1 = require("./classify.js");
const BREAKING_LABELS = ['breaking', 'breaking-change', 'major'];
function fileBreadthFactor(commits) {
    const files = new Set();
    for (const c of commits)
        for (const f of c.files)
            files.add(f);
    const count = files.size;
    if (count === 0)
        return null;
    // 0-100: 1 file = 5, 10 = 50, 20+ = 100
    const score = Math.min(100, Math.round(count * 5));
    return { kind: 'file-breadth', score, detail: `${count} unique file${count === 1 ? '' : 's'} touched` };
}
function breakingLabelFactor(commits) {
    const hits = commits.filter((c) => {
        const labels = c.labels.map((l) => l.toLowerCase());
        return labels.some((l) => BREAKING_LABELS.includes(l)) || (0, classify_js_1.classifyCommit)(c) === 'breaking';
    });
    if (!hits.length)
        return null;
    const score = Math.min(100, hits.length * 40);
    return { kind: 'breaking-label', score, detail: `${hits.length} breaking change${hits.length === 1 ? '' : 's'}` };
}
function testSignalFactor(commits) {
    const substantive = commits.filter((c) => {
        const t = (0, classify_js_1.classifyCommit)(c);
        return t !== 'docs' && t !== 'test' && t !== 'chore';
    });
    if (substantive.length === 0)
        return null;
    const withTests = substantive.filter((c) => c.files.some((f) => /(^|\/)(test|tests|__tests__|spec)\//.test(f.toLowerCase()) || /\.(test|spec)\.[^/]+$/.test(f.toLowerCase())));
    const total = substantive.length;
    const ratio = withTests.length / total;
    // fewer test-touching commits => higher risk
    const score = Math.round((1 - ratio) * 100);
    return { kind: 'test-signal', score, detail: `${withTests.length}/${total} commits touch tests` };
}
function churnFactor(commits) {
    if (commits.length === 0)
        return null;
    // churn = commits touching the same file more than once
    const fileCounts = new Map();
    for (const c of commits)
        for (const f of new Set(c.files))
            fileCounts.set(f, (fileCounts.get(f) ?? 0) + 1);
    const churned = [...fileCounts.values()].filter((n) => n >= 2).length;
    const score = Math.min(100, churned * 20);
    return { kind: 'churn', score, detail: `${churned} file${churned === 1 ? '' : 's'} touched by multiple commits` };
}
function levelFor(score) {
    if (score >= 75)
        return 'critical';
    if (score >= 50)
        return 'high';
    if (score >= 25)
        return 'medium';
    return 'low';
}
/** Score risk from file breadth, breaking labels, test signals and churn. */
function scoreRisk(commits) {
    const factors = [fileBreadthFactor(commits), breakingLabelFactor(commits), testSignalFactor(commits), churnFactor(commits)]
        .filter((f) => f !== null);
    const score = factors.length ? Math.round(factors.reduce((s, f) => s + f.score, 0) / factors.length) : 0;
    return { level: levelFor(score), score, factors };
}
