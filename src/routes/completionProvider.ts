import * as path from 'node:path';
import * as vscode from 'vscode';
import { RUBY_AND_VIEW_SELECTORS } from '../shared/selectors';
import { buildUrlHelperSnippet } from './buildSnippet';
import type { RouteIndexManager } from './routeIndexManager';

const ROUTE_CONTEXT =
	/(?:link_to|redirect_to|button_to|\Wvisit[(\s]|(?:url|path):\s+|(?:url|path)\s*=)/;

const HELPER_PREFIX = /(?:^|[\s(,{])([\w]*)$/;

function controllerMatchScore(relativePath: string, controller: string): number {
	const normalized = relativePath
		.replace(/^app\/(?:controllers|views)\//, '')
		.replace(/\.[^/]+$/, '');
	const fileParts = normalized.split(path.sep);
	const controllerParts = controller.split('/');
	let score = 0;
	for (let i = 0; i < fileParts.length && i < controllerParts.length; i++) {
		if (fileParts[i] === controllerParts[i]) {
			score += 1;
		} else {
			break;
		}
	}
	return score;
}

function typedHelperPrefix(document: vscode.TextDocument, position: vscode.Position): string {
	const linePrefix = document.getText(
		new vscode.Range(new vscode.Position(position.line, 0), position),
	);
	const match = HELPER_PREFIX.exec(linePrefix);
	return match?.[1] ?? '';
}

export class RouteCompletionProvider implements vscode.CompletionItemProvider {
	constructor(private readonly manager: RouteIndexManager) {}

	async provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
		token: vscode.CancellationToken,
	): Promise<vscode.CompletionItem[] | null> {
		const linePrefix = document.getText(
			new vscode.Range(new vscode.Position(position.line, 0), position),
		);
		if (!ROUTE_CONTEXT.test(linePrefix)) {
			return null;
		}

		if (token.isCancellationRequested) {
			return null;
		}

		const resolved = await this.manager.resolveForDocument(document);
		if (token.isCancellationRequested) {
			return null;
		}
		if (!resolved || resolved.index.size === 0) {
			return null;
		}

		const prefix = typedHelperPrefix(document, position);
		const relativePath = vscode.workspace.asRelativePath(document.uri);

		const itemsWithScore: Array<{ item: vscode.CompletionItem; score: number }> = [];
		for (const [helper, route] of resolved.index.entries()) {
			if (prefix && !helper.startsWith(prefix)) {
				continue;
			}
			const item = new vscode.CompletionItem(
				`${helper}_path`,
				vscode.CompletionItemKind.Method,
			);
			item.detail = [...route.actions]
				.map((action) => `${route.controller}#${action}`)
				.join(', ');
			item.insertText = buildUrlHelperSnippet(helper, route.params);
			const score = controllerMatchScore(relativePath, route.controller);
			itemsWithScore.push({ item, score });
		}

		if (itemsWithScore.length === 0) {
			return null;
		}

		const maxScore = Math.max(...itemsWithScore.map(({ score }) => score));
		const best = itemsWithScore.find(({ score }) => score === maxScore);
		if (best) {
			best.item.preselect = true;
		}

		return itemsWithScore.map(({ item }) => item);
	}
}

export function registerRouteCompletionProvider(
	context: vscode.ExtensionContext,
	manager: RouteIndexManager,
): void {
	const provider = new RouteCompletionProvider(manager);
	for (const selector of RUBY_AND_VIEW_SELECTORS) {
		context.subscriptions.push(
			vscode.languages.registerCompletionItemProvider(selector, provider, '_', ':'),
		);
	}
}
