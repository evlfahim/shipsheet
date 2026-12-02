# ShipSheet

> ShipSheet turns local commits, PRs and issues into a one-page ship note that explains why to ship, what could break, and how to roll back.

Task: ShipSheet: local-first release sheet generator that turns commits, PRs and issues into a one-page ship note with risks and rollback; better than changelogs by explaining why ship #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- plain changelogs that list commits without intent
- release notes tools that require cloud accounts
- issue trackers that show status but not ship risk
- PR dashboards that do not produce a decision-ready one-pager

## Features
- local-first parsing of git log, branches, tags and PR/issue metadata
- grouped ship note: why ship, user impact, breaking changes, risks, rollback
- risk scoring from touched files, labels, test coverage signals and change size
- rollback plan generated from tags, migrations and config changes
- one-page HTML and Markdown output with copyable summary
- offline-friendly CLI plus local web preview
- fixture-driven tests and deterministic output
- plugin-ready core API separate from CLI/web UI

## Stack
TypeScript/Node CLI with Vitest, plain HTML/CSS/JS local preview, no paid services; optional VS Code extension wrapper

## Becoming a plugin
Keep src/core pure and dependency-light (parse, score, render). Expose a ShipSheetPlugin interface: init(repoPath), generate(options), render(format). Wrap it as a VS Code extension command, a GitHub/GitLab CI step, or a local web app without changing the core.

## Steps
- [x] 1. npm init and add TypeScript, Vitest, and a src/core + src/cli + src/web layout; run npm test
- [x] 2. Define core types for Commit, PullRequest, Issue, Risk, Rollback and ShipSheet; add fixtures
- [x] 3. Implement git log/tag parser and unit tests for sample history
- [x] 4. Add PR/issue adapter interface with local fixture and optional gh/git CLI adapter
- [x] 5. Implement change classification: feature, fix, breaking, docs, test, chore
- [x] 6. Implement risk scoring from file breadth, breaking labels, test signals and recent churn
- [x] 7. Implement rollback generator from tags, migrations, config changes and feature flags
- [x] 8. Render deterministic Markdown and one-page HTML output
- [x] 9. Add CLI command: shipsheet generate --repo . --out dist/ship-note.html
- [x] 10. Add local web preview server that loads generated JSON and renders the sheet
- [x] 11. Add end-to-end fixture test: repo fixture -> JSON -> HTML/Markdown
- [x] 12. Add plugin API module and a minimal VS Code extension skeleton
- [x] 13. Write README with install, run, generate, preview and plugin-wrapping instructions
- [x] 14. Fix range filtering in src/core/git.ts and fixture loading so --from alone and --from/--to with --fixture-dir both filter commits
- [x] 15. Fix vscode/tsconfig.json moduleResolution (use node16/bundler) and install vscode/ dependencies so npm run compile works
- [x] 16. Validate --port (reject NaN/out-of-range) and print a friendly EADDRINUSE hint in the preview server
- [x] 17. Add generate-specific --help output and make the HTML title/generatedAt reflect repo/version
