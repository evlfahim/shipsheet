# ShipSheet

ShipSheet turns local commits, PRs and issues into a one-page **ship note** that explains why to ship, what could break, and how to roll back — better than a plain changelog because it carries intent, risk and rollback, not just a commit list.

Local-first: no cloud account required. Works offline against your git repo; optional `gh` CLI adapter for PRs/issues.

## Install

```sh
npm install
npm run build
```

This compiles TypeScript to `dist/` and exposes the `shipsheet` binary (`dist/cli/index.js`).

## Run

```sh
# run the test suite
npm test

# generate a ship note for the current repo
node dist/cli/index.js generate --repo . --out dist/ship-note.html
```

Or link the CLI globally:

```sh
npm link
shipsheet generate --repo . --out dist/ship-note.html
```

## Generate

```sh
shipsheet generate [--repo <path>] [--out <file>] [--format html|markdown|json]
                   [--from <ref>] [--to <ref>] [--fixture-dir <dir>]
```

- `--repo` — repository path (default: `.`)
- `--out` — output file (default: `dist/ship-note.<ext>`)
- `--format` — `html` (default), `markdown` or `json`
- `--from` / `--to` — commit range (default: full history)
- `--fixture-dir` — load PRs/issues from local JSON fixtures (`commits.json`, `pull-requests.json`, `issues.json`) instead of the `gh` CLI

Examples:

```sh
shipsheet generate --repo . --format markdown --out dist/ship-note.md
shipsheet generate --repo . --format json --out dist/ship-note.json
shipsheet generate --repo . --from v1.0.0 --to HEAD --format html
shipsheet generate --fixture-dir test/fixtures --format json
```

The generated note contains: why ship, user impact, breaking changes, risks (with a 0–100 score), rollback plan, PRs/issues and the commit list. Output is deterministic for a given input. The HTML title and Markdown header reflect the repo name and version (derived from the newest tag, or `unreleased`), and `generatedAt` is the wall-clock generation time.

Run `shipsheet generate --help` for generate-specific help (`shipsheet preview --help` for preview).

## Preview

```sh
shipsheet preview [--json <file>] [--port <n>] [--host <addr>]
```

- `--json` — generated ShipSheet JSON (default: `dist/ship-note.json`)
- `--port` — port (default: `4173`)
- `--host` — host (default: `127.0.0.1`)

Then open http://127.0.0.1:4173/ — the server serves the rendered one-page HTML at `/`, the raw JSON at `/sheet.json`, and a health check at `/health`.

```sh
shipsheet generate --format json --out dist/ship-note.json
shipsheet preview --json dist/ship-note.json --port 4173
```

## Plugin API

The core is a pure, dependency-light module (`src/core`) with a plugin-ready interface (`src/plugin`):

```ts
import { createShipSheetPlugin } from 'shipsheet/dist/plugin/index.js';

const plugin = createShipSheetPlugin();
plugin.init('/path/to/repo');
const sheet = await plugin.generate({ fixtureDir: 'test/fixtures' });
const html = plugin.render('html', sheet);
const md = plugin.render('markdown', sheet);
const json = plugin.render('json', sheet);
```

Interface:

```ts
interface ShipSheetPlugin {
  init(repoPath: string): Promise<void> | void;
  generate(options?: ShipSheetPluginOptions): Promise<ShipSheet>;
  render(format: 'html' | 'markdown' | 'json', sheet?: ShipSheet): string;
}
```

### Wrapping it

- **VS Code extension** — see `vscode/` (skeleton): registers a `shipsheet.generate` command that opens the rendered HTML in a webview.
- **GitHub/GitLab CI** — run `shipsheet generate --format markdown --out ship-note.md` in a job and upload the artifact, or call the plugin API from a small Node script.
- **Local web app** — serve `dist/ship-note.json` with `shipsheet preview`, or embed the rendered HTML/JSON in your own UI.

## Project layout

```
src/core/    pure logic: types, git parsing, adapters, classify, risk, rollback, generate, render
src/cli/     shipsheet CLI (generate / preview)
src/web/     local preview server
src/plugin/  plugin API (createShipSheetPlugin)
vscode/      minimal VS Code extension skeleton
test/        Vitest suite + fixtures
```

## Development

```sh
npm test        # run Vitest
npm run build   # compile TypeScript
```
