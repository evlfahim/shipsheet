"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRollback = generateRollback;
const MIGRATION_RE = /(^|\/)(migrations?|migrate|db\/migrations?|prisma\/migrations?)\//i;
const CONFIG_RE = /(^|\/)(config|\.env|\.env\.|package\.json|tsconfig|\.github\/workflows|docker-compose|Dockerfile|\.npmrc|\.nvmrc)/i;
const FLAG_RE = /(^|\/)(flags?|feature-flags?|features?)\//i;
function isMigration(file) {
    return MIGRATION_RE.test(file) || /(^|\/)(migrate|migration)[^/]*\.(sql|ts|js|json|yaml|yml)$/i.test(file);
}
function isConfig(file) {
    return CONFIG_RE.test(file) || /(^|\/)(config|settings|app)\.(json|ya?ml|toml|ini|env)$/i.test(file);
}
function isFlag(file) {
    return FLAG_RE.test(file) || /feature[-_]?flag/i.test(file);
}
/** Generate a rollback plan from tags, migrations, config changes and feature flags. */
function generateRollback(commits, tags = []) {
    const steps = [];
    const notes = [];
    let order = 1;
    const migrationFiles = new Set();
    const configFiles = new Set();
    const flagFiles = new Set();
    const flagCommits = [];
    for (const c of commits) {
        for (const f of c.files) {
            if (isMigration(f))
                migrationFiles.add(f);
            if (isConfig(f))
                configFiles.add(f);
            if (isFlag(f))
                flagFiles.add(f);
        }
        if (/\b(flag|feature-flag|feature flag|toggle)\b/i.test(c.subject + ' ' + c.body))
            flagCommits.push(c);
    }
    const targetTag = tags[0];
    if (targetTag) {
        steps.push({ order: order++, action: `Revert to tag ${targetTag}`, detail: `Checkout or redeploy the release at tag ${targetTag}` });
    }
    else {
        notes.push('No tags found; rollback target is the previous known-good commit.');
    }
    if (flagFiles.size || flagCommits.length) {
        steps.push({
            order: order++,
            action: 'Disable feature flags',
            detail: `Toggle off flags touched by this release (${[...flagFiles].slice(0, 5).join(', ') || flagCommits.map((c) => c.shortHash).join(', ')})`,
        });
    }
    if (migrationFiles.size) {
        steps.push({
            order: order++,
            action: 'Roll back database migrations',
            detail: `Apply down migrations for: ${[...migrationFiles].slice(0, 5).join(', ')}${migrationFiles.size > 5 ? ` (+${migrationFiles.size - 5} more)` : ''}`,
        });
        notes.push('Migrations may not be perfectly reversible; verify data compatibility before rolling back.');
    }
    if (configFiles.size) {
        steps.push({
            order: order++,
            action: 'Restore previous configuration',
            detail: `Revert config changes in: ${[...configFiles].slice(0, 5).join(', ')}${configFiles.size > 5 ? ` (+${configFiles.size - 5} more)` : ''}`,
        });
    }
    if (steps.length === 0) {
        steps.push({ order: 1, action: 'Redeploy previous release', detail: 'No tags, migrations, config or flags detected; redeploy the previous known-good build.' });
    }
    return { targetTag, steps, notes };
}
