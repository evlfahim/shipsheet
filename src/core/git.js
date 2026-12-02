"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOG_FORMAT = void 0;
exports.parseGitLog = parseGitLog;
exports.parseTags = parseTags;
exports.loadGitHistory = loadGitHistory;
exports.loadTags = loadTags;
const node_child_process_1 = require("node:child_process");
const FIELD_SEP = '\x1f';
const RECORD_SEP = '\x1e';
/** Parse raw `git log` output (see LOG_FORMAT) into Commit objects (files/tags/labels left empty). */
function parseGitLog(raw) {
    const commits = [];
    for (const record of raw.split(RECORD_SEP)) {
        const trimmed = record.trim();
        if (!trimmed)
            continue;
        const parts = trimmed.split(FIELD_SEP);
        if (parts.length < 5)
            continue;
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
function parseTags(raw) {
    return raw
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
}
exports.LOG_FORMAT = `%H${FIELD_SEP}%h${FIELD_SEP}%an${FIELD_SEP}%aI${FIELD_SEP}%s${FIELD_SEP}%b${RECORD_SEP}`;
function git(repoPath, args) {
    return (0, node_child_process_1.execFileSync)('git', ['-C', repoPath, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}
function filesFor(repoPath, hash) {
    const out = git(repoPath, ['show', '--pretty=format:', '--name-only', hash]);
    return out.split('\n').map((l) => l.trim()).filter(Boolean);
}
function tagsFor(repoPath, hash) {
    const out = git(repoPath, ['tag', '--points-at', hash]);
    return parseTags(out);
}
/** Load commits for a repo (optionally within from..to range). */
function loadGitHistory(repoPath, opts = {}) {
    const range = opts.from && opts.to ? `${opts.from}..${opts.to}` : opts.to ? `${opts.to}` : undefined;
    const args = ['log', `--format=${exports.LOG_FORMAT}`];
    if (range)
        args.push(range);
    const raw = git(repoPath, args);
    const commits = parseGitLog(raw);
    for (const c of commits) {
        c.files = filesFor(repoPath, c.hash);
        c.tags = tagsFor(repoPath, c.hash);
    }
    return commits;
}
/** List all tags in the repo. */
function loadTags(repoPath) {
    return parseTags(git(repoPath, ['tag', '--sort=-creatordate']));
}
