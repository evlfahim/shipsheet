import type { ShipSheet } from './types.js';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function riskBadge(level: string): string {
  return level.toUpperCase();
}

/** Render a ShipSheet as deterministic Markdown. */
export function renderMarkdown(sheet: ShipSheet): string {
  const lines: string[] = [];
  lines.push(`# Ship Sheet — ${sheet.repoName || 'repo'} ${sheet.version}`);
  lines.push('');
  lines.push(`- Generated: ${sheet.generatedAt}`);
  lines.push(`- Repo: ${sheet.repoName || sheet.repoPath || 'unknown'}`);
  lines.push(`- Version: ${sheet.version}`);
  if (sheet.range.from || sheet.range.to) lines.push(`- Range: ${sheet.range.from ?? 'start'}..${sheet.range.to ?? 'HEAD'}`);
  lines.push(`- Risk: ${sheet.risks.level.toUpperCase()} (${sheet.risks.score}/100)`);
  lines.push('');
  lines.push('## Why ship');
  lines.push(sheet.summary.whyShip);
  lines.push('');
  lines.push('## User impact');
  lines.push(sheet.summary.userImpact);
  lines.push('');
  if (sheet.summary.breakingChanges.length) {
    lines.push('## Breaking changes');
    for (const b of sheet.summary.breakingChanges) lines.push(`- ${b}`);
    lines.push('');
  }
  lines.push('## Changes');
  for (const group of sheet.changes) {
    lines.push(`### ${group.type}`);
    for (const item of group.items) lines.push(`- ${item}`);
    lines.push('');
  }
  lines.push('## Risks');
  lines.push(`Score: ${sheet.risks.score}/100 (${sheet.risks.level})`);
  for (const f of sheet.risks.factors) lines.push(`- ${f.kind}: ${f.score}/100 — ${f.detail}`);
  lines.push('');
  lines.push('## Rollback');
  if (sheet.rollback.targetTag) lines.push(`Target tag: ${sheet.rollback.targetTag}`);
  for (const s of sheet.rollback.steps) lines.push(`${s.order}. ${s.action} — ${s.detail}`);
  for (const n of sheet.rollback.notes) lines.push(`> ${n}`);
  lines.push('');
  if (sheet.pullRequests.length) {
    lines.push('## Pull requests');
    for (const pr of sheet.pullRequests) lines.push(`- #${pr.number} ${pr.title} (${pr.state})`);
    lines.push('');
  }
  if (sheet.issues.length) {
    lines.push('## Issues');
    for (const i of sheet.issues) lines.push(`- #${i.number} ${i.title} (${i.state})`);
    lines.push('');
  }
  lines.push('## Commits');
  for (const c of sheet.commits) lines.push(`- ${c.shortHash} ${c.subject} (${c.author})`);
  lines.push('');
  return lines.join('\n');
}

/** Render a ShipSheet as a one-page HTML document. */
export function renderHtml(sheet: ShipSheet): string {
  const changesHtml = sheet.changes.map((g) => `
    <section class="group">
      <h3>${esc(g.type)}</h3>
      <ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    </section>`).join('');
  const factorsHtml = sheet.risks.factors.map((f) => `<li><strong>${esc(f.kind)}</strong>: ${f.score}/100 — ${esc(f.detail)}</li>`).join('');
  const stepsHtml = sheet.rollback.steps.map((s) => `<li><strong>${esc(s.action)}</strong> — ${esc(s.detail)}</li>`).join('');
  const notesHtml = sheet.rollback.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('');
  const breakingHtml = sheet.summary.breakingChanges.length
    ? `<section><h2>Breaking changes</h2><ul>${sheet.summary.breakingChanges.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></section>`
    : '';
  const prsHtml = sheet.pullRequests.length
    ? `<section><h2>Pull requests</h2><ul>${sheet.pullRequests.map((p) => `<li>#${p.number} ${esc(p.title)} <span class="muted">(${esc(p.state)})</span></li>`).join('')}</ul></section>`
    : '';
  const issuesHtml = sheet.issues.length
    ? `<section><h2>Issues</h2><ul>${sheet.issues.map((i) => `<li>#${i.number} ${esc(i.title)} <span class="muted">(${esc(i.state)})</span></li>`).join('')}</ul></section>`
    : '';
  const commitsHtml = sheet.commits.map((c) => `<li><code>${esc(c.shortHash)}</code> ${esc(c.subject)} <span class="muted">(${esc(c.author)})</span></li>`).join('');
  const range = sheet.range.from || sheet.range.to ? `${esc(sheet.range.from ?? 'start')}..${esc(sheet.range.to ?? 'HEAD')}` : 'all';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ship Sheet — ${esc(sheet.repoName || 'repo')} ${esc(sheet.version)}</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 860px; margin: 0 auto; padding: 2rem 1.25rem 4rem; line-height: 1.5; }
  h1 { font-size: 1.75rem; margin: 0 0 .25rem; }
  h2 { font-size: 1.15rem; border-bottom: 1px solid #8884; padding-bottom: .25rem; margin-top: 2rem; }
  h3 { font-size: .95rem; text-transform: uppercase; letter-spacing: .05em; margin: 1rem 0 .25rem; color: #888; }
  .meta { color: #888; font-size: .85rem; margin-bottom: 1.5rem; }
  .badge { display: inline-block; padding: .15rem .6rem; border-radius: 999px; font-weight: 700; font-size: .8rem; background: #f59e0b22; color: #b45309; border: 1px solid #f59e0b55; }
  .summary { background: #10b98118; border: 1px solid #10b98144; border-radius: 8px; padding: 1rem 1.25rem; }
  .note { background: #f59e0b18; border-left: 4px solid #f59e0b; padding: .5rem .75rem; border-radius: 4px; font-size: .9rem; }
  .muted { color: #888; font-size: .85em; }
  code { background: #8882; padding: .1em .35em; border-radius: 4px; font-size: .85em; }
  ul { padding-left: 1.25rem; }
  li { margin: .2rem 0; }
  .copy { position: fixed; top: 1rem; right: 1rem; }
  .copy button { font: inherit; padding: .4rem .8rem; border-radius: 6px; border: 1px solid #8886; background: transparent; cursor: pointer; }
</style>
</head>
<body>
<div class="copy"><button onclick="navigator.clipboard.writeText(document.getElementById('summary-text').innerText)">Copy summary</button></div>
<h1>Ship Sheet <span class="muted">— ${esc(sheet.repoName || 'repo')} ${esc(sheet.version)}</span></h1>
<div class="meta">Generated ${esc(sheet.generatedAt)} · Repo ${esc(sheet.repoName || sheet.repoPath || 'unknown')} · Version ${esc(sheet.version)} · Range ${range} · <span class="badge">${esc(riskBadge(sheet.risks.level))} ${sheet.risks.score}/100</span></div>
<div class="summary" id="summary-text">
  <h2>Why ship</h2>
  <p>${esc(sheet.summary.whyShip)}</p>
  <h2>User impact</h2>
  <p>${esc(sheet.summary.userImpact)}</p>
</div>
${breakingHtml}
<section><h2>Changes</h2>${changesHtml}</section>
<section><h2>Risks</h2><p>Score <strong>${sheet.risks.score}/100</strong> (${esc(sheet.risks.level)})</p><ul>${factorsHtml}</ul></section>
<section><h2>Rollback</h2>${sheet.rollback.targetTag ? `<p>Target tag: <code>${esc(sheet.rollback.targetTag)}</code></p>` : ''}<ol>${stepsHtml}</ol>${notesHtml}</section>
${prsHtml}
${issuesHtml}
<section><h2>Commits (${sheet.commits.length})</h2><ul>${commitsHtml}</ul></section>
</body>
</html>
`;
}
