import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderHtml, renderMarkdown } from '../src/core/render.js';
import type { ShipSheet } from '../src/core/types.js';

const CLI = 'dist/cli/index.js';

describe('end-to-end fixture pipeline', () => {
  it('fixture -> JSON -> HTML/Markdown is consistent and deterministic', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shipsheet-e2e-'));
    try {
      const jsonPath = join(dir, 'sheet.json');
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--format', 'json', '--out', jsonPath], { stdio: 'pipe' });
      const sheet = JSON.parse(readFileSync(jsonPath, 'utf8')) as ShipSheet;

      // JSON shape
      expect(sheet.version).toBe('v1.0.0');
      expect(sheet.commits.length).toBeGreaterThan(0);
      expect(sheet.risks.score).toBeGreaterThanOrEqual(0);
      expect(sheet.risks.score).toBeLessThanOrEqual(100);
      expect(sheet.rollback.steps.length).toBeGreaterThan(0);
      expect(sheet.summary.whyShip.length).toBeGreaterThan(0);

      // HTML/Markdown derived from the JSON match the core renderers
      const html = renderHtml(sheet);
      const md = renderMarkdown(sheet);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain(sheet.summary.whyShip);
      expect(html).toContain(`${sheet.risks.score}/100`);
      expect(md).toContain('# Ship Sheet');
      expect(md).toContain(sheet.summary.whyShip);
      expect(md).toContain(`Score: ${sheet.risks.score}/100`);

      // Determinism: rendering twice yields identical output
      expect(renderHtml(sheet)).toBe(html);
      expect(renderMarkdown(sheet)).toBe(md);

      // CLI-generated markdown matches core render of the same JSON (ignoring the wall-clock timestamp)
      const mdPath = join(dir, 'note.md');
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--format', 'markdown', '--out', mdPath], { stdio: 'pipe' });
      const stripGenerated = (t: string) => t.replace(/^- Generated: .*$/m, '- Generated: <ts>');
      expect(stripGenerated(readFileSync(mdPath, 'utf8'))).toBe(stripGenerated(md));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
