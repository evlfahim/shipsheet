"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyCommit = classifyCommit;
exports.classifyCommits = classifyCommits;
const TYPE_PREFIX = /^(feat|feature|fix|docs?|test|chore|refactor|perf|style|build|ci)(\(.+?\))?(!)?:/i;
/** Classify a single commit into a ChangeType. */
function classifyCommit(commit) {
    const labels = commit.labels.map((l) => l.toLowerCase());
    if (labels.includes('breaking'))
        return 'breaking';
    if (/BREAKING CHANGE/i.test(commit.body) || /^[a-z]+(\(.+?\))?!:/i.test(commit.subject))
        return 'breaking';
    const m = commit.subject.match(TYPE_PREFIX);
    if (m) {
        const t = m[1].toLowerCase();
        if (t === 'feat' || t === 'feature')
            return 'feature';
        if (t === 'fix')
            return 'fix';
        if (t === 'docs' || t === 'doc')
            return 'docs';
        if (t === 'test')
            return 'test';
        if (t === 'chore' || t === 'refactor' || t === 'perf' || t === 'style' || t === 'build' || t === 'ci')
            return 'chore';
    }
    const files = commit.files.map((f) => f.toLowerCase());
    if (files.length && files.every((f) => /(^|\/)(test|tests|__tests__|spec)\//.test(f) || /\.(test|spec)\.[^/]+$/.test(f)))
        return 'test';
    if (files.length && files.every((f) => /\.(md|markdown|rst|txt)$/.test(f) || /(^|\/)docs?\//.test(f)))
        return 'docs';
    if (labels.includes('feature'))
        return 'feature';
    if (labels.includes('fix'))
        return 'fix';
    if (labels.includes('docs'))
        return 'docs';
    if (labels.includes('test'))
        return 'test';
    if (labels.includes('chore'))
        return 'chore';
    return 'chore';
}
/** Group commits by change type, preserving order of first appearance. */
function classifyCommits(commits) {
    const order = ['breaking', 'feature', 'fix', 'docs', 'test', 'chore'];
    const groups = new Map();
    for (const c of commits) {
        const t = classifyCommit(c);
        const label = `${c.shortHash} ${c.subject}`;
        if (!groups.has(t))
            groups.set(t, []);
        groups.get(t).push(label);
    }
    const result = [];
    for (const t of order) {
        const items = groups.get(t);
        if (items && items.length)
            result.push({ type: t, items });
    }
    return result;
}
