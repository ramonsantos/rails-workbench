import * as assert from 'node:assert';
import * as vscode from 'vscode';

suite('integration smoke', () => {
	test('vscode Uri.file works', () => {
		const uri = vscode.Uri.file('/tmp/example');
		assert.strictEqual(uri.fsPath, '/tmp/example');
	});
});
