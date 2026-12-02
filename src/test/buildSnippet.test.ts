import * as assert from 'node:assert';
import {
	buildUrlHelperSnippet,
	buildUrlHelperSnippetText,
} from '../routes/buildSnippet';
import * as vscode from 'vscode';

suite('buildUrlHelperSnippetText', () => {
	test('path/url chooser without params', () => {
		assert.strictEqual(
			buildUrlHelperSnippetText('products', []),
			'products_${1|path,url|}',
		);
	});

	test('includes placeholder args', () => {
		assert.strictEqual(
			buildUrlHelperSnippetText('product', ['id', 'format']),
			'product_${1|path,url|}(${2:id}, ${3:format})${4}',
		);
	});
});

suite('buildUrlHelperSnippet', () => {
	test('wraps text in SnippetString', () => {
		const snippet = buildUrlHelperSnippet('users', []);
		assert.ok(snippet instanceof vscode.SnippetString);
		assert.strictEqual(
			(snippet as { value: string }).value,
			'users_${1|path,url|}',
		);
	});
});
