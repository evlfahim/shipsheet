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
      expect(sheet.version).toBe('v1.0.0');
      expect(sheet.commits.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('CLI range filtering with fixtures', () => {
  it('--from alone filters fixture commits', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shipsheet-'));
    try {
      const json = join(dir, 'note.json');
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--from', 'c3d4e5f60718293a4b5c6d7e8f90123456789ab1', '--format', 'json', '--out', json]);
      const sheet = JSON.parse(readFileSync(json, 'utf8'));
      expect(sheet.commits.length).toBe(2);
      expect(sheet.commits.map((c: any) => c.shortHash)).toEqual(['a1b2c3d', 'b2c3d4e']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--from/--to with --fixture-dir filters commits', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shipsheet-'));
    try {
      const json = join(dir, 'note.json');
      execFileSync('node', [CLI, 'generate', '--fixture-dir', 'test/fixtures', '--from', 'd4e5f60718293a4b5c6d7e8f90123456789ab12c', '--to', 'c3d4e5f60718293a4b5c6d7e8f90123456789ab1', '--format', 'json', '--out', json]);
      const sheet = JSON.parse(readFileSync(json, 'utf8'));
      expect(sheet.commits.map((c: any) => c.shortHash)).toEqual(['c3d4e5f']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('CLI help', () => {
  it('generate --help prints generate-specific help', () => {
    const out = execFileSync('node', [CLI, 'generate', '--help'], { encoding: 'utf8' });
    expect(out).toContain('shipsheet generate');
    expect(out).toContain('--fixture-dir');
    expect(out).not.toContain('Preview options');
  });

  it('preview --help prints preview-specific help', () => {
    const out = execFileSync('node', [CLI, 'preview', '--help'], { encoding: 'utf8' });
    expect(out).toContain('shipsheet preview');
    expect(out).toContain('--port');
    expect(out).not.toContain('--fixture-dir');
  });

  it('no command prints global help and exits 1', () => {
    try {
      execFileSync('node', [CLI], { encoding: 'utf8', stdio: 'pipe' });
      expect.unreachable();
    } catch (e: any) {
      expect(e.status).toBe(1);
      expect(e.stdout.toString()).toContain('Usage:');
    }
  });
});
