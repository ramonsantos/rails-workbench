import * as assert from 'node:assert';
import * as path from 'node:path';
import * as vscode from 'vscode';

type VscodeTest = typeof vscode & {
	__setWorkspaceFolders: (folders: vscode.WorkspaceFolder[]) => void;
	__setActiveTextEditor: (editor: vscode.TextEditor | undefined) => void;
};

const vsc = vscode as VscodeTest;
import {
	clearRailsRootCache,
	findRailsRoot,
	findRailsRootForWorkbench,
	railsRootCandidates,
	registerRailsRootCache,
} from '../rails/railsRoot';

function setStatExists(paths: Set<string>): () => void {
	const original = vscode.workspace.fs.stat;
	vscode.workspace.fs.stat = async (uri) => {
		if (paths.has(uri.fsPath)) {
			return {} as never;
		}
		throw new Error('ENOENT');
	};
	return () => {
		vscode.workspace.fs.stat = original;
	};
}

suite('findRailsRoot', () => {
	test('finds config/environment.rb upward', async () => {
		clearRailsRootCache();
		const railsRoot = path.join('/workspace', 'myapp');
		const envRb = path.join(railsRoot, 'config', 'environment.rb');
		const view = path.join(railsRoot, 'app', 'views', 'home', 'index.html.erb');
		const restore = setStatExists(new Set([envRb]));
		const found = await findRailsRoot(view);
		assert.strictEqual(found, railsRoot);
		const cached = await findRailsRoot(view);
		assert.strictEqual(cached, railsRoot);
		restore();
	});

	test('caches miss as null', async () => {
		clearRailsRootCache();
		const restore = setStatExists(new Set());
		const dir = path.join('/nowhere', 'project');
		assert.strictEqual(await findRailsRoot(dir), null);
		assert.strictEqual(await findRailsRoot(dir), null);
		restore();
	});

	test('treats directory path as start dir', async () => {
		clearRailsRootCache();
		const railsRoot = path.join('/workspace', 'app2');
		const envRb = path.join(railsRoot, 'config', 'environment.rb');
		const restore = setStatExists(new Set([envRb]));
		assert.strictEqual(await findRailsRoot(railsRoot), railsRoot);
		restore();
	});

	test('wires cache invalidation once', async () => {
		clearRailsRootCache();
		const restore = setStatExists(new Set());
		await findRailsRoot(path.join('/a', 'b', 'file.rb'));
		await findRailsRoot(path.join('/c', 'd', 'other.rb'));
		restore();
	});

	test('registerRailsRootCache disposes watchers', async () => {
		const subscriptions: { dispose: () => void }[] = [];
		registerRailsRootCache({
			subscriptions,
		} as vscode.ExtensionContext);
		assert.ok(subscriptions.length >= 1);
		for (const d of subscriptions) {
			d.dispose();
		}
		clearRailsRootCache();
		const restore = setStatExists(new Set());
		await findRailsRoot(path.join('/re', 'wire', 'file.rb'));
		restore();
	});
});

suite('railsRootCandidates roots', () => {
	test('stops at filesystem root', () => {
		const candidates = railsRootCandidates(path.parse('/').root);
		assert.deepStrictEqual(candidates, [path.parse('/').root]);
	});

	test('handles dirname loop guard', () => {
		const candidates = railsRootCandidates(path.join('/a', 'b'));
		assert.ok(candidates.includes(path.join('/a', 'b')));
		assert.ok(candidates.includes('/a'));
	});

	test('breaks when parent equals current dir', () => {
		const stuck = path.join('/fixtures', 'stuck');
		const candidates = railsRootCandidates(stuck, {
			dirname: (value) => (value === stuck ? stuck : path.dirname(value)),
		});
		assert.deepStrictEqual(candidates, [stuck]);
	});
});

suite('findRailsRootForWorkbench', () => {
	test('uses active editor then workspace folders', async () => {
		clearRailsRootCache();
		vsc.__setWorkspaceFolders([]);
		const railsRoot = path.join('/ws', 'shop');
		const envRb = path.join(railsRoot, 'config', 'environment.rb');
		const restore = setStatExists(new Set([envRb]));
		vsc.__setActiveTextEditor({
			document: { fileName: path.join(railsRoot, 'README.md') },
		} as vscode.TextEditor);
		assert.strictEqual(await findRailsRootForWorkbench(), railsRoot);

		vsc.__setActiveTextEditor(undefined);
		vsc.__setWorkspaceFolders([
			{ uri: vscode.Uri.file(railsRoot) } as vscode.WorkspaceFolder,
		]);
		assert.strictEqual(await findRailsRootForWorkbench(), railsRoot);

		vsc.__setActiveTextEditor(undefined);
		vsc.__setWorkspaceFolders([]);
		restore();
	});

	test('skips active editor when no root and checks folders', async () => {
		clearRailsRootCache();
		const railsRoot = path.join('/work', 'api');
		const envRb = path.join(railsRoot, 'config', 'environment.rb');
		const restore = setStatExists(new Set([envRb]));
		vsc.__setActiveTextEditor({
			document: { fileName: '/other/deep/nested/file.rb' },
		} as vscode.TextEditor);
		vsc.__setWorkspaceFolders([
			{ uri: vscode.Uri.file(railsRoot) } as vscode.WorkspaceFolder,
		]);
		assert.strictEqual(await findRailsRootForWorkbench(), railsRoot);
		vsc.__setActiveTextEditor(undefined);
		vsc.__setWorkspaceFolders([]);
		restore();
	});

	test('returns null when no editor or folders match', async () => {
		clearRailsRootCache();
		const restore = setStatExists(new Set());
		vsc.__setActiveTextEditor(undefined);
		vsc.__setWorkspaceFolders([]);
		assert.strictEqual(await findRailsRootForWorkbench(), null);
		restore();
	});

	test('handles missing workspaceFolders', async () => {
		clearRailsRootCache();
		vsc.__setWorkspaceFolders(null as unknown as vscode.WorkspaceFolder[]);
		vsc.__setActiveTextEditor(undefined);
		const restore = setStatExists(new Set());
		assert.strictEqual(await findRailsRootForWorkbench(), null);
		restore();
		vsc.__setWorkspaceFolders([]);
	});
});
