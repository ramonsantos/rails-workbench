import * as vscode from 'vscode';

/** Builds the Insert Text/snippet body for a URL helper. */
export function buildUrlHelperSnippetText(
	helper: string,
	params: readonly string[],
): string {
	let snippet = `${helper}_\${1|path,url|}`;
	if (params.length > 0) {
		const args = params.map((param, index) => `\${${index + 2}:${param}}`);
		snippet = `${snippet}(${args.join(', ')})\${${params.length + 2}}`;
	}
	return snippet;
}

export function buildUrlHelperSnippet(
	helper: string,
	params: readonly string[],
): vscode.SnippetString {
	return new vscode.SnippetString(
		buildUrlHelperSnippetText(helper, params),
	);
}
