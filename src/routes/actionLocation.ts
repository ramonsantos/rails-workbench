import * as vscode from 'vscode';
import { findActionLine } from './findActionLine';

const actionLineCache = new Map<string, { mtime: number; line: number }>();

export async function actionDefinitionPosition(
	controllerUri: vscode.Uri,
	action: string,
): Promise<vscode.Position> {
	const cacheKey = `${controllerUri.toString()}::${action}`;
	try {
		const stat = await vscode.workspace.fs.stat(controllerUri);
		const cached = actionLineCache.get(cacheKey);
		if (cached && cached.mtime === stat.mtime) {
			return new vscode.Position(Math.max(0, cached.line), 0);
		}
		const document = await vscode.workspace.openTextDocument(controllerUri);
		const line = findActionLine(document.getText(), action);
		actionLineCache.set(cacheKey, {
			mtime: stat.mtime,
			line: line < 0 ? 0 : line,
		});
		return new vscode.Position(line < 0 ? 0 : line, 0);
	} catch {
		return new vscode.Position(0, 0);
	}
}
