import { describe, it, expect } from 'vitest';
import { createShipSheetPlugin } from '../src/plugin/index.js';

const FIXTURES = 'test/fixtures';

describe('plugin API', () => {
  it('init + generate + render produces deterministic output', async () => {
    const plugin = createShipSheetPlugin({ fixtureDir: FIXTURES });
    plugin.init('.');
    const sheet = await plugin.generate({ fixtureDir: FIXTURES });
    expect(sheet.version).toBe('v1.0.0');
    expect(sheet.commits.length).toBeGreaterThan(0);
    const md = plugin.render('markdown');
    expect(md).toContain('## Risks');
    const html = plugin.render('html');
    expect(html).toContain('<!DOCTYPE html>');
    const json = plugin.render('json');
    expect(JSON.parse(json).version).toBe('v1.0.0');
  });

  it('render throws when no sheet available', () => {
    const plugin = createShipSheetPlugin({ fixtureDir: FIXTURES });
    expect(() => plugin.render('markdown')).toThrow();
  });

  it('render accepts explicit sheet', async () => {
    const plugin = createShipSheetPlugin({ fixtureDir: FIXTURES });
    const sheet = await plugin.generate({ fixtureDir: FIXTURES });
    expect(plugin.render('markdown', sheet)).toContain('## Commits');
  });
});
