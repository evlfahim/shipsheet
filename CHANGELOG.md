# Changelog

## 0.1.0

Initial release.

- Local-first parsing of git log, branches, tags and PR/issue metadata
- Grouped ship note: why ship, user impact, breaking changes, risks, rollback
- Risk scoring (0–100) from file breadth, breaking labels, test signals and recent churn
- Rollback plan generated from tags, migrations, config changes and feature flags
- One-page HTML and Markdown output with a copyable summary
- Offline-friendly CLI (`shipsheet generate` / `shipsheet preview`) plus local web preview
- Fixture-driven tests and deterministic output
- Plugin-ready core API (`createShipSheetPlugin`) with a minimal VS Code extension skeleton
