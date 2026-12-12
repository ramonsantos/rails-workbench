# Rails Workbench

[![CI](https://github.com/ramonsantos/rails-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/ramonsantos/rails-workbench/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

VS Code / Cursor extension for **Ruby on Rails** productivity: partials, schema, URL helpers, models, method visibility, and related editor tooling.

## Tech stack

| Area | Technologies |
|------|----------------|
| Extension | TypeScript, VS Code Extension API, ESLint |
| Targets | Ruby, ERB, Haml, Slim, `db/schema.rb`, Rails routes |
| Config | VS Code settings (`package.json` contributes) |

**Topics (GitHub):** `vscode-extension`, `ruby-on-rails`, `typescript`, `cursor` — full list in [`.github/PUBLISHING.md`](.github/PUBLISHING.md).

## Features

### Activity Bar (Rails Workbench view)

- **Open latest migration** under `db/migrate/`

### Partial go to definition

In **ERB**, **Haml**, and **Slim** files, with the cursor inside the string of a partial `render`, use **Go to Definition** (F12) to open the matching partial under `app/views` (or relative to the current template).

Supported forms include:

- `render "products/form"`
- `render partial: "admin/header"`
- `render :partial => 'shared/footer'`

When locale or variant files exist (`_form.en.html.erb`, `_form.html+phone.erb`), all matching candidates are offered. Resolved paths stay inside the Rails app tree (no escape via `..`).

### Database schema (`db/schema.rb`)

In **Ruby**, **ERB**, **Haml**, and **Slim**:

- **Go to Definition** on `user.email` or a column inside an `app/models` file opens the column line in `db/schema.rb` (only when the column exists in the parsed schema).
- **Completion** after `.` on a table/receiver, on `validates :`, or on `Model.human_attribute_name :`.
- Commands **Open Schema Table** and **Insert Schema Column**.

Requires `db/schema.rb` in the project. For `schema_format = :sql`, keep generating a Ruby schema dump in development.

### Models and associations

In **Ruby** files under `app/models`, **Go to Definition** on `has_many`, `belongs_to`, `has_one`, and related macros jumps to the associated model when the target can be resolved. Model paths are confined to `app/models` under the Rails root.

### URL helpers (routes)

In **Ruby**, **ERB**, **Haml**, and **Slim**:

- **Go to Definition** on `products_path` / `products_url` opens the matching controller action(s).
- **Completion** after `link_to`, `redirect_to`, `visit`, `path:`, etc.
- Command **Rails Workbench: Insert URL Helper**.

Routes are loaded by running a configurable shell command (default `bundle exec rails routes`). For Docker:

- `rails-workbench.routes.command`: e.g. `docker compose exec -T web bin/rails routes`
- `rails-workbench.routes.workingDirectory`: directory where that command should run (when not the Rails root).

The routes command runs via the workspace shell (`shell: true`). The extension requires a **trusted workspace** (Restricted Mode disables it) because workspace settings can override that command — same trust model as VS Code tasks.

### Method visibility (Ruby)

In **Ruby** class/module files, optionally color **method names** by visibility:

- `rails-workbench.methodVisibility.publicMethodColor`
- `rails-workbench.methodVisibility.privateMethodColor`
- `rails-workbench.methodVisibility.protectedMethodColor`

Leave a setting empty to keep the theme default. Set a hex color (e.g. `#3DDC97`) to enable highlighting for that visibility.

## Configuration

- `rails-workbench.partials.viewFileExtensions`: template extensions used when resolving partials (default: `html.erb`, `html.haml`, `html.slim`).
- `rails-workbench.routes.command` / `rails-workbench.routes.workingDirectory`: how routes are loaded.
- `rails-workbench.methodVisibility.*Color`: optional method-name colors.

## Requirements

- VS Code / Cursor compatible with `engines.vscode` in `package.json` (currently `^1.85.0`).
- A Rails project with `config/environment.rb` somewhere above the open file in the workspace tree.
- A **trusted** workspace (routes loading runs a shell command).
- Routes features require the configured command to succeed (Ruby/Bundler or Docker, not a running web server).

## Development

**Prerequisites:** Node.js and npm.

```bash
npm install
npm run compile
npm test
```

### Local install in VS Code

```bash
npm run compile && npm run package && code --install-extension ./rails-workbench-0.1.0.vsix --force
```

The `.vsix` filename includes the `version` field from `package.json`; adjust the path if you bump the version. Use `cursor --install-extension` instead of `code` when installing into Cursor.

```bash
npm run test:unit          # mocha + c8 (100% gate on pure modules)
npm run test:integration   # @vscode/test-electron smoke tests
```

Reload the window after installing so activation events apply.

## Cursor

- [`.cursorignore`](.cursorignore) — index/context exclusions for build artifacts.
- [`AGENTS.md`](AGENTS.md) — conventions for contributors and AI agents (including English-only content).

## License

[MIT](LICENSE). See [CONTRIBUTING.md](CONTRIBUTING.md) to propose changes.
