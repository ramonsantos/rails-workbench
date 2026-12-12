'use strict';

/** Minimal vscode stub for Node unit tests (no Electron). */
const EventEmitter = require('node:events');

class Uri {
	constructor(fsPath) {
		this.fsPath = fsPath;
		this.scheme = 'file';
	}
	static file(fsPath) {
		return new Uri(fsPath);
	}
	toString() {
		return `file://${this.fsPath}`;
	}
}

class Position {
	constructor(line, character) {
		this.line = line;
		this.character = character;
	}
}

class Range {
	constructor(a, b, c, d) {
		if (typeof a === 'number') {
			this.start = new Position(a, b);
			this.end = new Position(c, d);
		} else {
			this.start = a;
			this.end = b;
		}
	}
}

class SnippetString {
	constructor(value) {
		this.value = value;
	}
}

class MarkdownString {
	constructor(value) {
		this.value = value;
	}
}

class CompletionItem {
	constructor(label, kind) {
		this.label = label;
		this.kind = kind;
	}
}

const CompletionItemKind = { Field: 4, Method: 1 };

const FileType = { File: 1, Directory: 2 };

let workspaceFolders = [];
const configValues = new Map();
/** @type {unknown[]} */
const registeredWebviewProviders = [];

const vscode = {
	Uri,
	Position,
	Range,
	SnippetString,
	MarkdownString,
	CompletionItem,
	CompletionItemKind,
	FileType,
	ProgressLocation: { Window: 1 },
	workspace: {
		isTrusted: true,
		get workspaceFolders() {
			return workspaceFolders;
		},
		getConfiguration(section) {
			return {
				get(key, defaultValue) {
					const full = section ? `${section}.${key}` : key;
					return configValues.has(full)
						? configValues.get(full)
						: defaultValue;
				},
			};
		},
		fs: {
			async stat() {
				return { mtime: 1, type: FileType.File, size: 0, ctime: 0 };
			},
			async readFile() {
				return Buffer.from('');
			},
			async readDirectory() {
				return [];
			},
		},
		createFileSystemWatcher() {
			return {
				onDidCreate() {
					return { dispose() {} };
				},
				onDidChange() {
					return { dispose() {} };
				},
				onDidDelete() {
					return { dispose() {} };
				},
				dispose() {},
			};
		},
		findFiles: async () => [],
		onDidChangeWorkspaceFolders() {
			return { dispose() {} };
		},
		onDidChangeConfiguration() {
			return { dispose() {} };
		},
		onDidChangeTextDocument() {
			return { dispose() {} };
		},
		onDidOpenTextDocument() {
			return { dispose() {} };
		},
		onDidCloseTextDocument() {
			return { dispose() {} };
		},
		asRelativePath(uri) {
			return typeof uri === 'string' ? uri : uri.fsPath;
		},
		openTextDocument: async () => ({
			getText: () => '',
			lineCount: 0,
			lineAt: () => ({ text: '' }),
		}),
	},
	window: {
		activeTextEditor: undefined,
		visibleTextEditors: [],
		showErrorMessage: async () => undefined,
		showWarningMessage: async () => undefined,
		showTextDocument: async () => undefined,
		showQuickPick: async () => undefined,
		withProgress: async (_opts, task) =>
			task(
				{},
				{
					isCancellationRequested: false,
					onCancellationRequested: () => ({ dispose() {} }),
				},
			),
		createTextEditorDecorationType() {
			return { dispose() {} };
		},
		onDidChangeActiveTextEditor() {
			return { dispose() {} };
		},
		onDidChangeVisibleTextEditors() {
			return { dispose() {} };
		},
		registerWebviewViewProvider(_id, provider) {
			registeredWebviewProviders.push(provider);
			return { dispose() {} };
		},
	},
	commands: {
		registerCommand() {
			return { dispose() {} };
		},
		executeCommand: async () => undefined,
	},
	languages: {
		registerDefinitionProvider() {
			return { dispose() {} };
		},
		registerCompletionItemProvider() {
			return { dispose() {} };
		},
	},
	EventEmitter,
	/** test helper */
	__setConfig(key, value) {
		configValues.set(key, value);
	},
	__clearConfig() {
		configValues.clear();
	},
	__getLastWebviewProvider() {
		return registeredWebviewProviders.at(-1);
	},
	__clearWebviewProviders() {
		registeredWebviewProviders.length = 0;
	},
	__setWorkspaceFolders(folders) {
		workspaceFolders = folders;
	},
	__setActiveTextEditor(editor) {
		vscode.window.activeTextEditor = editor;
	},
	__setWorkspaceTrusted(trusted) {
		vscode.workspace.isTrusted = trusted;
	},
};

module.exports = vscode;
