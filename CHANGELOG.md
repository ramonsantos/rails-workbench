# Change Log

All notable changes to the "rails-workbench" extension are documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/).

## [0.1.0] — 2026-12-12

Initial release.

### Added

- Activity Bar **Rails Workbench** view with **Open Latest Migration** (`rails-workbench.migrations.openLatest`).
- **Go to Definition** for Rails partials in ERB, Haml, and Slim (`render`, `partial:`, locale and variant candidates).
- **Go to Definition** and **completion** for `db/schema.rb` columns in Ruby, ERB, Haml, and Slim; commands **Open Schema Table** and **Insert Schema Column**.
- **Go to Definition** for model associations (`has_many`, `belongs_to`, `has_one`, and related macros) under `app/models`.
- **Go to Definition** and **completion** for URL helpers (`*_path` / `*_url`); command **Insert URL Helper**; configurable `rails routes` command (including Docker).
- Optional **method visibility** coloring for public, private, and protected Ruby method names.
- Workspace trust requirement for the routes shell command (`untrustedWorkspaces` unsupported).
- Path confinement so partial and model resolution stay inside the Rails app tree.
- Configurable partial view extensions and routes working directory.
- Support for VS Code / Cursor `^1.85.0` and later.
