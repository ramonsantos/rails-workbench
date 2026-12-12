import * as path from 'node:path';
import * as vscode from 'vscode';
import { pathExists } from './pathExists';

const rootCache = new Map<string, string | null>();
let cacheInvalidationWired = false;
const cacheDisposables: vscode.Disposable[] = [];

export interface RailsRootWalkDeps {
	dirname?: (value: string) => string;
}

/** Directories to walk upward from (inclusive), deepest first. */
export function railsRootCandidates(
	startDir: string,
	deps: RailsRootWalkDeps = {},
): string[] {
	const dirname = deps.dirname ?? path.dirname;
	const candidates: string[] = [];
	let dir = path.resolve(startDir);
	const root = path.parse(dir).root;
	while (true) {
		candidates.push(dir);
		if (dir === root) {
			break;
		}
		const parent = dirname(dir);
		if (parent === dir) {
			break;
		}
		dir = parent;
	}
	return candidates;
}

export function environmentRbPath(railsRoot: string): string {
	return path.join(railsRoot, 'config', 'environment.rb');
}

export function clearRailsRootCache(): void {
	rootCache.clear();
}

function wireCacheInvalidation(): void {
	if (cacheInvalidationWired) {
		return;
	}
	cacheInvalidationWired = true;
	cacheDisposables.push(
		vscode.workspace.onDidChangeWorkspaceFolders(() => clearRailsRootCache()),
	);
	const watcher = vscode.workspace.createFileSystemWatcher(
		'**/config/environment.rb',
	);
	watcher.onDidCreate(() => clearRailsRootCache());
	watcher.onDidDelete(() => clearRailsRootCache());
	watcher.onDidChange(() => clearRailsRootCache());
	cacheDisposables.push(watcher);
}

/** Register cache watchers on the extension context so they dispose with deactivate. */
export function registerRailsRootCache(context: vscode.ExtensionContext): void {
	wireCacheInvalidation();
	context.subscriptions.push({
		dispose: () => {
			for (const d of cacheDisposables) {
				d.dispose();
			}
			cacheDisposables.length = 0;
			cacheInvalidationWired = false;
			clearRailsRootCache();
		},
	});
}

export async function findRailsRoot(startPath: string): Promise<string | null> {
	wireCacheInvalidation();
	const startDir = path.extname(startPath)
		? path.dirname(startPath)
		: startPath;
	const cacheKey = path.resolve(startDir);
	if (rootCache.has(cacheKey)) {
		return rootCache.get(cacheKey)!;
	}

	for (const candidate of railsRootCandidates(startDir)) {
		const envUri = vscode.Uri.file(environmentRbPath(candidate));
		if (await pathExists(envUri)) {
			rootCache.set(cacheKey, candidate);
			return candidate;
		}
	}
	rootCache.set(cacheKey, null);
	return null;
}

export async function findRailsRootForWorkbench(): Promise<string | null> {
	const active = vscode.window.activeTextEditor;
	if (active) {
		const root = await findRailsRoot(active.document.fileName);
		if (root) {
			return root;
		}
	}
	for (const folder of vscode.workspace.workspaceFolders ?? []) {
		const root = await findRailsRoot(folder.uri.fsPath);
		if (root) {
			return root;
		}
	}
	return null;
}
