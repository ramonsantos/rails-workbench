# Agent instructions — Rails Workbench

This file guides humans and AI agents working in this repository.

## Repository layout

This repository is a **single VS Code / Cursor extension** (TypeScript). The repository root is the extension package.

## Language policy (required)

**All project content must be written in English**, including:

- Source code: identifiers (types, classes, functions, variables, constants, files)
- Comments and docstrings in code
- `README.md`, `CHANGELOG.md`, `AGENTS.md`, and other documentation
- User-facing strings in the extension (`package.json` `displayName`/`description`, configuration descriptions, command titles)
- Commit messages and pull request descriptions (when contributing)

Do not introduce Portuguese or other languages in the codebase or docs unless explicitly requested for localization.

User-facing chat with contributors may be in any language; **artifacts in git stay in English**.

## Extension development

- Entry: `src/extension.ts`
- Shared helpers: `src/shared/` (selectors, escapeRegex, stringCase)
- Rails infrastructure: `src/rails/` (railsRoot, pathExists, inflect, isModelFile)
- Activity Bar sidebar: `src/activityBar/homeView.ts` (webview; open latest migration command)
- Latest migration: `src/migrations/` (`pickLatestMigration`, `openLatestMigration`)
- Partial go-to-definition: `src/partials/`
- URL helpers (routes): `src/routes/` — load via `rails-workbench.routes.command`
- DB schema: `src/schema/`
- Models / associations: `src/models/`
- Method visibility decorations: `src/methodVisibility/`
- Build: `npm run compile` (tsc → `out/`); `npm run bundle` (esbuild for publish)
- Tests: `npm run test:unit` (mocha + c8), `npm run test:integration` (`@vscode/test-electron`)
- Local install: `npx @vscode/vsce package --no-dependencies` → install the generated `.vsix`

Activation: `onView:rails-workbench.home` and `onLanguage` for `ruby`, `erb`, `haml`, and `slim`.

## Engineering principles

- Keep changes small and scoped; match existing TypeScript and VS Code API patterns
- Prefer pure, testable modules for parsing and path resolution; use `vscode` APIs only at the edges (providers)
- Do not commit `node_modules/`, `out/`, `.vscode-test/`, `*.vsix`, or coverage output (see [`.gitignore`](.gitignore))

## Ignore files

- [`.gitignore`](.gitignore) — version control
- [`.cursorignore`](.cursorignore) — Cursor indexing (similar artifacts, keep `src/` and config files indexed)
