import * as vscode from 'vscode';
import {
	parseExplicitTableName,
	parsePrimaryModelClass,
} from './parseModelDeclaration';
import { tableNameForModelClass } from './modelTableName';

/** Cap model files per Rails root so huge trees do not block the index. */
const MODEL_FILE_CAP = 500;
const REBUILD_DEBOUNCE_MS = 400;
const READ_CONCURRENCY = 12;

async function mapWithConcurrency<T, R>(
	items: T[],
	limit: number,
	fn: (item: T) => Promise<R>,
): Promise<R[]> {
	const results: R[] = new Array(items.length);
	let nextIndex = 0;

	async function worker(): Promise<void> {
		for (;;) {
			const i = nextIndex++;
			if (i >= items.length) {
				return;
			}
			results[i] = await fn(items[i]);
		}
	}

	const workers = Array.from(
		{ length: Math.min(limit, items.length) },
		() => worker(),
	);
	await Promise.all(workers);
	return results;
}

export class ModelTableNameIndex implements vscode.Disposable {
	private readonly byRoot = new Map<string, Map<string, string>>();
	private readonly watchKeys = new Set<string>();
	private readonly rebuildGeneration = new Map<string, number>();
	private readonly rebuildTimers = new Map<string, ReturnType<typeof setTimeout>>();
	private readonly warnedCap = new Set<string>();
	private readonly disposables: vscode.Disposable[] = [];

	async modelPathForTable(
		railsRoot: string,
		tableName: string,
	): Promise<string | undefined> {
		await this.ensureIndex(railsRoot);
		return this.byRoot.get(railsRoot)?.get(tableName);
	}

	private async ensureIndex(railsRoot: string): Promise<void> {
		if (!this.byRoot.has(railsRoot)) {
			await this.rebuild(railsRoot);
			this.watchModels(railsRoot);
		}
	}

	private watchModels(railsRoot: string): void {
		if (this.watchKeys.has(railsRoot)) {
			return;
		}
		this.watchKeys.add(railsRoot);
		const watcher = vscode.workspace.createFileSystemWatcher(
			new vscode.RelativePattern(
				vscode.Uri.file(railsRoot),
				'app/models/**/*.rb',
			),
		);
		const schedule = (): void => {
			const existing = this.rebuildTimers.get(railsRoot);
			if (existing) {
				clearTimeout(existing);
			}
			const timer = setTimeout(() => {
				this.rebuildTimers.delete(railsRoot);
				void this.rebuild(railsRoot);
			}, REBUILD_DEBOUNCE_MS);
			this.rebuildTimers.set(railsRoot, timer);
		};
		watcher.onDidChange(schedule);
		watcher.onDidCreate(schedule);
		watcher.onDidDelete(schedule);
		this.disposables.push(watcher);
	}

	private async rebuild(railsRoot: string): Promise<void> {
		const nextGen = (this.rebuildGeneration.get(railsRoot) ?? 0) + 1;
		this.rebuildGeneration.set(railsRoot, nextGen);

		const pattern = new vscode.RelativePattern(
			vscode.Uri.file(railsRoot),
			'app/models/**/*.rb',
		);
		const uris = await vscode.workspace.findFiles(
			pattern,
			undefined,
			MODEL_FILE_CAP,
		);
		if (this.rebuildGeneration.get(railsRoot) !== nextGen) {
			return;
		}

		if (uris.length >= MODEL_FILE_CAP && !this.warnedCap.has(railsRoot)) {
			this.warnedCap.add(railsRoot);
			void vscode.window.showWarningMessage(
				`Rails Workbench: model index capped at ${MODEL_FILE_CAP} files under app/models; some table→model mappings may be missing.`,
			);
		}

		const entries = await mapWithConcurrency(uris, READ_CONCURRENCY, async (uri) => {
			try {
				const bytes = await vscode.workspace.fs.readFile(uri);
				const source = Buffer.from(bytes).toString('utf8');
				const className = parsePrimaryModelClass(source);
				if (!className) {
					return null;
				}
				const table =
					parseExplicitTableName(source) ??
					tableNameForModelClass(className);
				return { table, path: uri.fsPath } as const;
			} catch {
				return null;
			}
		});

		if (this.rebuildGeneration.get(railsRoot) !== nextGen) {
			return;
		}

		const tableToPath = new Map<string, string>();
		for (const entry of entries) {
			if (entry && !tableToPath.has(entry.table)) {
				tableToPath.set(entry.table, entry.path);
			}
		}

		this.byRoot.set(railsRoot, tableToPath);
	}

	dispose(): void {
		for (const timer of this.rebuildTimers.values()) {
			clearTimeout(timer);
		}
		this.rebuildTimers.clear();
		for (const d of this.disposables) {
			d.dispose();
		}
		this.disposables.length = 0;
		this.byRoot.clear();
		this.watchKeys.clear();
		this.rebuildGeneration.clear();
		this.warnedCap.clear();
	}
}
