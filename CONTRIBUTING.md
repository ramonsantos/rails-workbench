# Contributing

Thanks for your interest in Rails Workbench.

## Repository layout

This repository is the VS Code / Cursor extension (TypeScript) at the root. See [`AGENTS.md`](AGENTS.md) for conventions (**English** for code, comments, and docs in git).

## Development

```bash
npm install
npm run compile
npm run lint
npm run test:unit
npm run test:integration   # downloads VS Code into .vscode-test/
```

Architecture notes:

- Pure parsers/resolvers live under feature folders and `src/rails/` / `src/shared/` — prefer testing these without Electron.
- VS Code providers/stores sit at the edges; keep `vscode` imports out of parse modules.
- Publish path: `npm run vscode:prepublish` runs `tsc` then esbuild bundle.

## Pull requests

- Keep changes focused.
- Run `npm run test:unit` (and integration when touching providers) before opening a PR.
- Use clear English commit messages and PR descriptions.

## Release

1. Bump `version` in `package.json` and update `CHANGELOG.md`.
2. `npm run package` (or `vsce package --no-dependencies`).
3. Confirm the `.vsix` does not contain `out/test`.

## Issues

Open a GitHub issue with steps to reproduce (Rails version, editor, extension version if installed from a `.vsix`).
