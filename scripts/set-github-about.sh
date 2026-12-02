#!/usr/bin/env bash
set -euo pipefail

if ! command -v gh >/dev/null 2>&1; then
	echo "Install GitHub CLI (gh) and run: gh auth login" >&2
	exit 1
fi

DESCRIPTION='VS Code and Cursor extension for Ruby on Rails: partials, schema, routes, models, and method visibility.'

TOPICS=(
	vscode-extension
	visual-studio-code
	cursor
	typescript
	ruby
	ruby-on-rails
	rails
	erb
	haml
	slim
)

gh repo edit \
	--description "${DESCRIPTION}" \
	--homepage "https://github.com/ramonsantos/rails-workbench#readme"

for topic in "${TOPICS[@]}"; do
	gh repo edit --add-topic "${topic}"
done

echo "Updated repository description, homepage, and topics."
