import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildShipSheet, renderMarkdown, renderHtml } from '../src/core/index.js';
import type { Commit, PullRequest, Issue } from '../src/core/types.js';

const commits = JSON.parse(readFileSync('test/fixtures/commits.json', 'utf8')) as Commit[];
const prs = JSON.parse(readFileSync('test/fixtures/pull-requests.json', 'utf8')) as PullRequest[];
const issues = JSON.parse(readFileSync('test/fixtures/issues.json', 'utf8')) as Issue[];

const sheet = buildShipSheet(commits, prs, issues, { generatedAt: '2026-11-28T00:00:00Z', repoPath: '.', from: 'v0.9.0', to: 'v1.0.0' });

describe('buildShipSheet', () => {
  it('builds a deterministic sheet', () => {
    expect(sheet.version).toBe('1');
    expect(sheet.summary.whyShip).toBeTruthy();
    expect(sheet.changes.length).toBeGreaterThan(0);
    expect(sheet.risks.score).toBeGreaterThanOrEqual(0);
    expect(sheet.rollback.steps.length).toBeGreaterThan(0);
  });
});

describe('renderMarkdown', () => {
  it('renders all sections deterministically', () => {
    const md = renderMarkdown(sheet);
    expect(md).toContain('# Ship Sheet');
    expect(md).toContain('## Why ship');
    expect(md).toContain('## Rollback');
    expect(md).toContain('## Commits');
    expect(renderMarkdown(sheet)).toBe(md);
  });
});

describe('renderHtml', () => {
  it('renders a one-page HTML document', () => {
    const html = renderHtml(sheet);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Ship Sheet');
    expect(html).toContain('Copy summary');
    expect(html).toContain('Rollback');
    expect(renderHtml(sheet)).toBe(html);
  });
  it('escapes HTML in content', () => {
    const html = renderHtml({ ...sheet, summary: { ...sheet.summary, whyShip: 'a <b> & "c"' } });
    expect(html).toContain('a &lt;b&gt; &amp; &quot;c&quot;');
  });
});
