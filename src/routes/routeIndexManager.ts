import * as path from 'node:path';
import * as vscode from 'vscode';
import { pathExists } from '../rails/pathExists';
import { environmentRbPath, findRailsRoot } from '../rails/railsRoot';
import { loadRoutesWithProgress } from './loadRoutes';
import type { RouteIndex } from './routeTypes';

const ROUTES_GLOB = '**/config/routes.rb';
const DEBOUNCE_MS = 1000;
const FAILURE_BACKOFF_MS = 45_000;

type RootLoadState = 'idle' | 'loading' | 'ready' | 'failed';

interface RootState {
	status: RootLoadState;
	lastAttemptAt: number;
	index?: RouteIndex;
	controller?: AbortController;
}

export class RouteIndexManager implements vscode.Disposable {
	private readonly roots = new Map<string, RootState>();
	private readonly loadGeneration = new Map<string, number>();
	private readonly watchedRoots = new Set<string>();
	private readonly disposables: vscode.Disposable[] = [];
	private lastErrorShownAt = 0;
	private discovered = false;

	constructor() {
		this.disposables.push(
			vscode.workspace.onDidChangeConfiguration((event) => {
				if (
					event.affectsConfiguration('rails-workbench.routes.command') ||
					event.affectsConfiguration('rails-workbench.routes.workingDirectory')
				) {
					void this.reloadAll();
				}
			}),
		);
	}

	private getOrCreateState(railsRoot: string): RootState {
		let state = this.roots.get(railsRoot);
		if (!state) {
			state = { status: 'idle', lastAttemptAt: 0 };
			this.roots.set(railsRoot, state);
		}
		return state;
	}

	private async ensureDiscovered(): Promise<void> {
		if (this.discovered) {
			return;
		}
		this.discovered = true;
		const roots = await this.discoverRailsRoots();
		for (const root of roots) {
			this.watchRoutesFiles(root);
		}
	}

	private async discoverRailsRoots(): Promise<string[]> {
		const files = await vscode.workspace.findFiles(
			ROUTES_GLOB,
			'**/node_modules/**',
		);
		const roots = new Set<string>();
		for (const uri of files) {
			const configDir = path.dirname(uri.fsPath);
			const root = path.dirname(configDir);
			if (await pathExists(vscode.Uri.file(environmentRbPath(root)))) {
				roots.add(root);
			}
		}
		return [...roots];
	}

	private watchRoutesFiles(railsRoot: string): void {
		if (this.watchedRoots.has(railsRoot)) {
			return;
		}
		this.watchedRoots.add(railsRoot);
		const base = vscode.Uri.file(railsRoot);
		const patterns = ['config/routes.rb', 'config/routes/**/*.rb'];
		for (const pattern of patterns) {
			const watcher = vscode.workspace.createFileSystemWatcher(
				new vscode.RelativePattern(base, pattern),
			);
			let timer: ReturnType<typeof setTimeout> | undefined;
			const schedule = (): void => {
				if (timer) {
					clearTimeout(timer);
				}
				timer = setTimeout(() => void this.refresh(railsRoot, true), DEBOUNCE_MS);
			};
			watcher.onDidChange(schedule);
			watcher.onDidCreate(schedule);
			watcher.onDidDelete(schedule);
			this.disposables.push(watcher, {
				dispose: () => {
					if (timer) {
						clearTimeout(timer);
					}
				},
			});
		}
	}

	private abortInFlight(railsRoot: string): void {
		const state = this.roots.get(railsRoot);
		if (state?.controller) {
			state.controller.abort();
			state.controller = undefined;
		}
	}

	/**
	 * @param force When true (watcher/config), bypass backoff and reload.
	 */
	async refresh(railsRoot: string, force = false): Promise<void> {
		const state = this.getOrCreateState(railsRoot);
		const now = Date.now();

		if (
			!force &&
			state.status === 'failed' &&
			now - state.lastAttemptAt < FAILURE_BACKOFF_MS
		) {
			return;
		}

		if (!force && state.status === 'ready' && state.index) {
			return;
		}

		if (!force && state.status === 'loading') {
			return;
		}

		this.abortInFlight(railsRoot);
		const controller = new AbortController();
		const generation = (this.loadGeneration.get(railsRoot) ?? 0) + 1;
		this.loadGeneration.set(railsRoot, generation);

		state.status = 'loading';
		state.lastAttemptAt = now;
		state.controller = controller;

		const result = await loadRoutesWithProgress(railsRoot, controller.signal);

		if (this.loadGeneration.get(railsRoot) !== generation) {
			return;
		}

		state.controller = undefined;
		state.lastAttemptAt = Date.now();

		if (result.ok) {
			state.index = result.index;
			state.status = 'ready';
			return;
		}

		state.status = 'failed';
		if (result.stderr) {
			this.showLoadErrorOnce(result.stderr);
		}
	}

	private showLoadErrorOnce(message: string): void {
		const now = Date.now();
		if (now - this.lastErrorShownAt < 10_000) {
			return;
		}
		this.lastErrorShownAt = now;
		void vscode.window.showErrorMessage(
			`Rails Workbench: failed to load routes (${message.trim()})`,
		);
	}

	async reloadAll(): Promise<void> {
		await this.ensureDiscovered();
		const roots =
			this.watchedRoots.size > 0
				? [...this.watchedRoots]
				: await this.discoverRailsRoots();
		await Promise.all(roots.map((root) => this.refresh(root, true)));
	}

	async resolveForDocument(
		document: vscode.TextDocument,
	): Promise<{ railsRoot: string; index: RouteIndex } | null> {
		await this.ensureDiscovered();
		const railsRoot = await findRailsRoot(document.fileName);
		if (!railsRoot) {
			return null;
		}

		this.watchRoutesFiles(railsRoot);
		const state = this.getOrCreateState(railsRoot);

		if (state.status === 'idle' || state.status === 'failed') {
			const now = Date.now();
			const canRetry =
				state.status === 'idle' ||
				now - state.lastAttemptAt >= FAILURE_BACKOFF_MS;
			if (canRetry) {
				await this.refresh(railsRoot, state.status === 'idle');
			}
		} else if (state.status === 'loading') {
			// Wait for in-flight load by polling generation briefly via refresh no-op path
			await this.waitForLoad(railsRoot);
		}

		const current = this.roots.get(railsRoot);
		return {
			railsRoot,
			index: current?.index ?? new Map(),
		};
	}

	private async waitForLoad(railsRoot: string): Promise<void> {
		const started = Date.now();
		while (Date.now() - started < FAILURE_BACKOFF_MS) {
			const state = this.roots.get(railsRoot);
			if (!state || state.status !== 'loading') {
				return;
			}
			await new Promise((r) => setTimeout(r, 50));
		}
	}

	dispose(): void {
		for (const state of this.roots.values()) {
			state.controller?.abort();
		}
		for (const disposable of this.disposables) {
			disposable.dispose();
		}
		this.disposables.length = 0;
		this.roots.clear();
		this.watchedRoots.clear();
	}
}
