import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Server } from 'node:http';
import { startPreviewServer, loadSheet } from '../src/web/server.js';
import { buildShipSheet } from '../src/core/generate.js';
import type { Commit } from '../src/core/types.js';

const commit: Commit = {
  hash: 'a'.repeat(40), shortHash: 'aaaaaaa', author: 'dev', date: '2026-01-01T00:00:00Z',
  subject: 'feat: x', body: '', files: ['src/a.ts'], tags: [], labels: [],
};

describe('web preview', () => {
  let dir: string;
  let jsonPath: string;
  let server: Server;
  let url: string;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'shipsheet-web-'));
    jsonPath = join(dir, 'sheet.json');
    const sheet = buildShipSheet([commit], [], [], { generatedAt: '2026-01-01T00:00:00Z' });
    writeFileSync(jsonPath, JSON.stringify(sheet));
    const started = await startPreviewServer({ jsonPath, port: 0 });
    server = started.server;
    url = started.url;
  });

  afterAll(async () => {
    await new Promise((r) => server.close(r));
    rmSync(dir, { recursive: true, force: true });
  });

  it('loadSheet parses valid JSON', () => {
    expect(loadSheet(jsonPath).risks).toBeDefined();
  });

  it('serves HTML at /', async () => {
    const res = await fetch(url);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(await res.text()).toContain('Ship Sheet');
  });

  it('serves JSON at /sheet.json and health at /health', async () => {
    const j = await fetch(url + 'sheet.json');
    expect(j.status).toBe(200);
    expect((await j.json()).version).toBe('unreleased');
    const h = await fetch(url + 'health');
    expect((await h.json()).ok).toBe(true);
  });

  it('404s unknown paths', async () => {
    const res = await fetch(url + 'nope');
    expect(res.status).toBe(404);
  });
});

describe('port validation', () => {
  it('rejects NaN and out-of-range ports', async () => {
    const { validatePort } = await import('../src/web/server.js');
    expect(() => validatePort(NaN)).toThrow(/Invalid port/);
    expect(() => validatePort(-1)).toThrow(/Invalid port/);
    expect(() => validatePort(65536)).toThrow(/Invalid port/);
    expect(() => validatePort(3.5)).toThrow(/Invalid port/);
    expect(() => validatePort(0)).not.toThrow();
    expect(() => validatePort(4173)).not.toThrow();
  });

  it('rejects invalid port via startPreviewServer', async () => {
    await expect(startPreviewServer({ jsonPath: 'x', port: NaN })).rejects.toThrow(/Invalid port/);
  });

  it('prints friendly EADDRINUSE hint', async () => {
    const { mkdtempSync: mk, writeFileSync: wf } = await import('node:fs');
    const { tmpdir: td } = await import('node:os');
    const { join: jn } = await import('node:path');
    const d = mk(jn(td(), 'shipsheet-eaddr-'));
    const jp = jn(d, 's.json');
    wf(jp, JSON.stringify({ risks: {}, summary: {} }));
    const first = await startPreviewServer({ jsonPath: jp, port: 0 });
    const p = (first.server.address() as { port: number }).port;
    await expect(startPreviewServer({ jsonPath: jp, port: p })).rejects.toThrow(/already in use/);
    await new Promise((r) => first.server.close(r));
  });
});
