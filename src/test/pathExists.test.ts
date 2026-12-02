import * as assert from 'node:assert';
import { pathExists } from '../rails/pathExists';
import * as vscode from 'vscode';

suite('pathExists', () => {
	test('true when stat succeeds', async () => {
		const original = vscode.workspace.fs.stat;
		vscode.workspace.fs.stat = async () => ({}) as never;
		assert.strictEqual(await pathExists(vscode.Uri.file('/tmp/foo')), true);
		vscode.workspace.fs.stat = original;
	});

	test('false when stat throws', async () => {
		const original = vscode.workspace.fs.stat;
		vscode.workspace.fs.stat = async () => {
			throw new Error('missing');
		};
		assert.strictEqual(await pathExists(vscode.Uri.file('/missing')), false);
		vscode.workspace.fs.stat = original;
	});
});
