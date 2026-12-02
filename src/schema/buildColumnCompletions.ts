import * as vscode from 'vscode';
import type { TableRecord } from './schemaTypes';

export interface ColumnCompletionData {
	label: string;
	detail: string;
	markdown: string;
}

export function buildColumnCompletionData(
	table: TableRecord,
): ColumnCompletionData[] {
	return [...table.columns.values()].map((column) => ({
		label: column.name,
		detail: `${table.className} — ${column.columnType}`,
		markdown: ['```ruby', column.lineText, '```'].join('\n'),
	}));
}

export function buildColumnCompletions(
	table: TableRecord,
): vscode.CompletionItem[] {
	return buildColumnCompletionData(table).map((data) => {
		const item = new vscode.CompletionItem(
			data.label,
			vscode.CompletionItemKind.Field,
		);
		item.detail = data.detail;
		item.documentation = new vscode.MarkdownString(data.markdown);
		return item;
	});
}
