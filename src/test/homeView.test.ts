import * as assert from 'node:assert';
import * as vscode from 'vscode';
import {
	getNonce,
	homeViewHtml,
	registerActivityBarHomeView,
} from '../activityBar/homeView';

suite('getNonce', () => {
	test('returns 32 alphanumeric characters', () => {
		const nonce = getNonce();
		assert.strictEqual(nonce.length, 32);
		assert.match(nonce, /^[A-Za-z0-9]{32}$/);
	});
});

suite('homeViewHtml', () => {
	test('embeds nonce in CSP and script', () => {
		const webview = { cspSource: 'https://vscode-cdn.net' };
		const html = homeViewHtml(webview as vscode.Webview, vscode.Uri.file('/ext'));
		assert.match(html, /Content-Security-Policy/);
		assert.match(html, /Open latest migration/);
		const nonceMatch = /script-src 'nonce-([^']+)'/.exec(html);
		assert.ok(nonceMatch);
		assert.ok(html.includes(`nonce="${nonceMatch![1]}"`));
	});
});

suite('registerActivityBarHomeView', () => {
	test('registers provider and command', () => {
		const mock = vscode as typeof vscode & {
			__clearWebviewProviders: () => void;
			__getLastWebviewProvider: () => {
				resolveWebviewView: (
					view: vscode.WebviewView,
					context: vscode.WebviewViewResolveContext,
					token: vscode.CancellationToken,
				) => void;
			};
		};
		mock.__clearWebviewProviders();
		const subscriptions: vscode.Disposable[] = [];
		const messages: Array<(message: { type?: string }) => void> = [];
		let disposeHandler: (() => void) | undefined;
		let listenerDisposed = false;
		const webviewView = {
			webview: {
				options: {},
				html: '',
				onDidReceiveMessage: (
					handler: (message: { type?: string }) => void,
					_this: unknown,
					disposables?: vscode.Disposable[],
				) => {
					const listener = {
						dispose() {
							listenerDisposed = true;
						},
					};
					disposables?.push(listener);
					messages.push(handler);
					return listener;
				},
				cspSource: 'vscode-webview:',
			},
			onDidDispose: (
				handler: () => void,
				_this: unknown,
				disposables?: vscode.Disposable[],
			) => {
				disposeHandler = () => {
					handler();
					for (const d of disposables ?? []) {
						d.dispose();
					}
				};
				return { dispose() {} };
			},
		} as unknown as vscode.WebviewView;

		const context = {
			extensionUri: vscode.Uri.file('/ext'),
			subscriptions,
		} as vscode.ExtensionContext;
		registerActivityBarHomeView(context);
		assert.ok(subscriptions.length > 0);

		const provider = mock.__getLastWebviewProvider();
		provider.resolveWebviewView(webviewView, {} as never, {} as never);
		assert.match(webviewView.webview.html, /Rails Workbench/);
		messages[0]({ type: 'openLatestMigration' });
		messages[0]({ type: 'other' });
		disposeHandler?.();
		assert.strictEqual(listenerDisposed, true);
	});
});
