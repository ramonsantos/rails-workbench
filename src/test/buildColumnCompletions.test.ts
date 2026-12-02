import * as assert from 'node:assert';
import {
	buildColumnCompletionData,
	buildColumnCompletions,
} from '../schema/buildColumnCompletions';
import type { TableRecord } from '../schema/schemaTypes';
import * as vscode from 'vscode';

const table: TableRecord = {
	tableName: 'users',
	className: 'User',
	createTableLine: 1,
	columns: new Map([
		[
			'email',
			{
				name: 'email',
				columnType: 'string',
				comment: undefined,
				line: 2,
				lineText: 't.string "email"',
			},
		],
	]),
};

suite('buildColumnCompletions', () => {
	test('buildColumnCompletionData', () => {
		const data = buildColumnCompletionData(table);
		assert.strictEqual(data.length, 1);
		assert.strictEqual(data[0].label, 'email');
		assert.match(data[0].detail, /User/);
		assert.match(data[0].markdown, /t\.string "email"/);
	});

	test('buildColumnCompletions returns Field items', () => {
		const items = buildColumnCompletions(table);
		assert.strictEqual(items.length, 1);
		assert.ok(items[0] instanceof vscode.CompletionItem);
		assert.strictEqual(items[0].label, 'email');
		assert.strictEqual(items[0].kind, vscode.CompletionItemKind.Field);
		assert.ok(items[0].documentation);
	});
});
