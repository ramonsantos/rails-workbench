# Change Log

All notable changes to the "rails-workbench" extension are documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [0.1.0] — 2026-12-01

### Added
- Shared `src/shared/` and consolidated `src/rails/` helpers (root detection cache, inflection, selectors).
- Unit test runner with `c8` coverage gates; esbuild bundle for publish.
- Command **Open Latest Migration** (`rails-workbench.migrations.openLatest`).
- Routes loading with failure backoff, abort in-flight loads, and lazy discovery.
- Schema and model-table indexes with lazy watch, delete invalidation, and debounced rebuilds.
- Route completion with cancellation token, prefix filter, and trigger characters.
- Package metadata, stricter TypeScript/ESLint, CI coverage gate, and package dry-run.

## [Unreleased]

### Changed
- Require trusted workspace for routes shell command; declare `untrustedWorkspaces.supported: false`.
- Route completion/definition use cached index only (background reload); completion requires a typed prefix and caps results.
- Confine partial and model go-to-definition paths within the Rails app tree.
- Lower `engines.vscode` to `^1.85.0`; ship CHANGELOG in the VSIX; categorize as Programming Languages.
- Prefer `crypto.randomBytes` for webview nonces; dispose Rails-root cache watchers with the extension.
