import { createServer, type Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderHtml } from '../core/render.js';
import type { ShipSheet } from '../core/types.js';

export interface PreviewOptions {
  jsonPath: string;
  port?: number;
  host?: string;
}

/** Load a generated ShipSheet JSON file. */
export function loadSheet(jsonPath: string): ShipSheet {
  const raw = readFileSync(resolve(jsonPath), 'utf8');
  const sheet = JSON.parse(raw) as ShipSheet;
  if (!sheet || typeof sheet !== 'object' || !sheet.risks || !sheet.summary) {
    throw new Error(`Invalid ShipSheet JSON at ${jsonPath}`);
  }
  return sheet;
}

/** Validate a port number (0 = ephemeral, allowed for tests). */
export function validatePort(port: number): void {
  if (typeof port !== 'number' || Number.isNaN(port) || !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${port} (expected an integer between 0 and 65535)`);
  }
}

/** Start a local preview server that renders a generated ShipSheet JSON. */
export async function startPreviewServer(opts: PreviewOptions): Promise<{ server: Server; url: string }> {
  const jsonPath = resolve(opts.jsonPath);
  const port = opts.port ?? 4173;
  const host = opts.host ?? '127.0.0.1';
  validatePort(port);

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://${host}:${port}`);
    if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    let sheet: ShipSheet;
    try {
      sheet = loadSheet(jsonPath);
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(`Failed to load sheet: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }
    if (url.pathname === '/sheet.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(sheet, null, 2));
      return;
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(renderHtml(sheet));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  });

  return new Promise((resolvePromise, reject) => {
    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err && err.code === 'EADDRINUSE') {
        reject(new Error(`Port ${port} is already in use. Try a different port with --port <n> or stop the process using it.`));
      } else {
        reject(err);
      }
    });
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      resolvePromise({ server, url: `http://${host}:${actualPort}/` });
    });
  });
}
