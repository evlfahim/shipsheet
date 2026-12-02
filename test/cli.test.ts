import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = 'dist/cli/index.js';

describe('CLI', () => {
  it('generates an HTML ship note from fixtures', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shipsheet-'));
    const out = join(dir, 'note.html');
    try {
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--out', out], { stdio: 'pipe' });
      const html = readFileSync(out, 'utf8');
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Ship Sheet');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('generates markdown and json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shipsheet-'));
    try {
      const md = join(dir, 'note.md');
      const json = join(dir, 'note.json');
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--format', 'markdown', '--out', md]);
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--format', 'json', '--out', json]);
      expect(readFileSync(md, 'utf8')).toContain('# Ship Sheet');
      const sheet = JSON.parse(readFileSync(json, 'utf8'));
      expect(sheet.version).toBe('1');
      expect(sheet.commits.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
