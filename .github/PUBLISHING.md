# GitHub repository profile

Use this when making the repository public (About sidebar on GitHub).

## Description (About)

Copy into **Settings → General → Description** or run `scripts/set-github-about.sh`:

> VS Code and Cursor extension for Ruby on Rails: partials, schema, routes, models, and method visibility.

Shorter alternative:

> Rails developer tools for VS Code/Cursor.

## Topics

Add in **About → Topics** (or via script):

`vscode-extension`, `visual-studio-code`, `cursor`, `typescript`, `ruby`, `ruby-on-rails`, `rails`, `erb`, `haml`, `slim`

## Website (optional)

Point **About → Website** to the extension README or a future Marketplace listing:

`https://github.com/ramonsantos/rails-workbench#readme`

## Before going public

- [ ] Confirm no secrets in git history (`.env`, tokens, private URLs).
- [ ] Add `LICENSE` (root) — MIT.
- [ ] Enable GitHub Actions on the repo so CI badge works.
- [ ] Decide default branch protection on `main` (optional).
- [ ] Confirm README/feature list matches shipped commands (no unused-routes claims).
- [ ] Run `npm run package` and confirm the `.vsix` excludes `out/test`.

## CLI (`gh`)

```bash
./scripts/set-github-about.sh
gh repo edit --visibility public   # when ready
```
