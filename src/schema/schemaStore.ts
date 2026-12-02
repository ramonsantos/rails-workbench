import * as path from 'node:path';
import * as vscode from 'vscode';
import { pathExists } from '../rails/pathExists';
import { findRailsRoot } from '../rails/railsRoot';
import { parseSchema } from './parseSchema';
import type { ParsedSchema } from './schemaTypes';

const DEBOUNCE_MS = 500;

export interface ResolvedSchema {
	railsRoot: string;
	schema: ParsedSchema;
	schemaUri: vscode.Uri;
}

export class SchemaStore implements vscode.Disposable {
	private readonly schemas = new Map<string, ParsedSchema>();
	private readonly schemaUris = new Map<string, vscode.Uri>();
	private readonly watchedRoots = new Set<string>();
	private readonly refreshGeneration = new Map<string, number>();
	private readonly disposables: vscode.Disposable[] = [];

	private clearSchemaForRoot(railsRoot: string): void {
		this.schemas.delete(railsRoot);
		this.schemaUris.delete(railsRoot);
	}

	private watchSchema(railsRoot: string): void {
		if (this.watchedRoots.has(railsRoot)) {
			return;
		}
		this.watchedRoots.add(railsRoot);
		const uri = vscode.Uri.file(path.join(railsRoot, 'db', 'schema.rb'));
		const watcher = vscode.workspace.createFileSystemWatcher(
			new vscode.RelativePattern(vscode.Uri.file(railsRoot), 'db/schema.rb'),
		);
		let timer: ReturnType<typeof setTimeout> | undefined;
		const schedule = (): void => {
			if (timer) {
				clearTimeout(timer);
			}
			timer = setTimeout(() => void this.refresh(railsRoot, uri), DEBOUNCE_MS);
		};
		watcher.onDidChange(schedule);
		watcher.onDidCreate(schedule);
		watcher.onDidDelete(() => {
			this.clearSchemaForRoot(railsRoot);
		});
		this.disposables.push(watcher, {
			dispose: () => {
				if (timer) {
					clearTimeout(timer);
				}
			},
		});
	}

	async refresh(railsRoot: string, uri: vscode.Uri): Promise<void> {
		const nextGen = (this.refreshGeneration.get(railsRoot) ?? 0) + 1;
		this.refreshGeneration.set(railsRoot, nextGen);

		try {
			const bytes = await vscode.workspace.fs.readFile(uri);
			if (this.refreshGeneration.get(railsRoot) !== nextGen) {
				return;
			}
			const source = Buffer.from(bytes).toString('utf8');
			const parsed = parseSchema(source);
			if (this.refreshGeneration.get(railsRoot) !== nextGen) {
				return;
			}
			this.schemas.set(railsRoot, parsed);
			this.schemaUris.set(railsRoot, uri);
		} catch {
			if (this.refreshGeneration.get(railsRoot) !== nextGen) {
				return;
			}
			this.clearSchemaForRoot(railsRoot);
		}
	}

	async resolveForDocument(
		document: vscode.TextDocument,
	): Promise<ResolvedSchema | null> {
		const railsRoot = await findRailsRoot(document.fileName);
		if (!railsRoot) {
			return null;
		}

		if (!this.schemas.has(railsRoot)) {
			const schemaPath = path.join(railsRoot, 'db', 'schema.rb');
			const uri = vscode.Uri.file(schemaPath);
			if (!(await pathExists(uri))) {
				return null;
			}
			await this.refresh(railsRoot, uri);
		}

		this.watchSchema(railsRoot);

		const schema = this.schemas.get(railsRoot);
		const schemaUri = this.schemaUris.get(railsRoot);
		if (!schema || !schemaUri) {
			return null;
		}

		return { railsRoot, schema, schemaUri };
	}

	getTableNames(railsRoot: string): string[] {
		const schema = this.schemas.get(railsRoot);
		return schema ? [...schema.tables.keys()].sort() : [];
	}

	dispose(): void {
		for (const disposable of this.disposables) {
			disposable.dispose();
		}
		this.disposables.length = 0;
		this.schemas.clear();
		this.schemaUris.clear();
		this.watchedRoots.clear();
		this.refreshGeneration.clear();
	}
}
