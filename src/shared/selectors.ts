import type * as vscode from 'vscode';

export const RUBY_AND_VIEW_SELECTORS = [
	{ language: 'ruby', scheme: 'file' },
	{ language: 'erb', scheme: 'file' },
	{ language: 'haml', scheme: 'file' },
	{ language: 'slim', scheme: 'file' },
] as const satisfies readonly vscode.DocumentSelector[];

export const VIEW_SELECTORS = [
	{ language: 'erb', scheme: 'file' },
	{ language: 'haml', scheme: 'file' },
	{ language: 'slim', scheme: 'file' },
] as const satisfies readonly vscode.DocumentSelector[];
