import * as vscode from 'vscode';
import { openLatestMigration } from '../migrations/openLatestMigration';

const VIEW_ID = 'rails-workbench.home';
const OPEN_LATEST_MIGRATION_CMD = 'rails-workbench.migrations.openLatest';

export function getNonce(): string {
	let text = '';
	const possible =
		'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	for (let i = 0; i < 32; i++) {
		text += possible.charAt(Math.floor(Math.random() * possible.length));
	}
	return text;
}

export function homeViewHtml(
	webview: vscode.Webview,
	_extensionUri: vscode.Uri,
): string {
	const nonce = getNonce();
	const csp = [
		`default-src 'none'`,
		`style-src ${webview.cspSource} 'unsafe-inline'`,
		`script-src 'nonce-${nonce}'`,
	].join('; ');

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <title>Rails Workbench</title>
  <style>
    body {
      font-family: var(--vscode-font-family);
      color: var(--vscode-foreground);
      background: var(--vscode-sideBar-background);
      margin: 0;
      padding: 0.35rem 0 0.5rem;
      line-height: 1.35;
      box-sizing: border-box;
    }
    h1 {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--vscode-sideBarSectionHeader-foreground, var(--vscode-descriptionForeground));
      margin: 0;
      padding: 0.35rem 0.85rem 0.2rem;
    }
    .actions {
      display: flex;
      flex-direction: column;
      gap: 1px;
      padding: 0 0.35rem;
    }
    button.action {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      width: 100%;
      margin: 0;
      padding: 0.4rem 0.5rem;
      font-family: inherit;
      color: var(--vscode-foreground);
      background: transparent;
      border: 1px solid transparent;
      border-radius: 4px;
      cursor: pointer;
      text-align: left;
    }
    button.action:hover {
      background: var(--vscode-list-hoverBackground);
    }
    button.action:active {
      background: var(--vscode-list-activeSelectionBackground);
      color: var(--vscode-list-activeSelectionForeground);
    }
    button.action:focus-visible {
      outline: 1px solid var(--vscode-focusBorder);
      outline-offset: -1px;
    }
    .icon {
      flex: 0 0 22px;
      width: 22px;
      height: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      color: var(--vscode-icon-foreground, var(--vscode-foreground));
      background: color-mix(in srgb, var(--vscode-foreground) 8%, transparent);
    }
    .icon svg {
      width: 16px;
      height: 16px;
      display: block;
    }
    .copy {
      display: flex;
      flex-direction: column;
      min-width: 0;
      gap: 1px;
    }
    .title {
      font-size: 13px;
      font-weight: 500;
      line-height: 1.25;
    }
    .hint {
      font-size: 11px;
      line-height: 1.25;
      color: var(--vscode-descriptionForeground);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    button.action:active .hint {
      color: inherit;
      opacity: 0.85;
    }
  </style>
</head>
<body>
  <h1>Rails Workbench</h1>
  <div class="actions">
    <button type="button" class="action" id="open-latest-migration">
      <span class="icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none">
          <path d="M3 2.5h7.2L13 5.3V13.5H3V2.5Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M10 2.6V5.4h2.8" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M8 12.2V7.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M6.1 9.1 8 7.2l1.9 1.9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
      <span class="copy">
        <span class="title">Open latest migration</span>
        <span class="hint">Newest file in db/migrate</span>
      </span>
    </button>
  </div>
  <script nonce="${nonce}">
    (function () {
      const vscode = acquireVsCodeApi();
      document.getElementById('open-latest-migration').addEventListener('click', () => {
        vscode.postMessage({ type: 'openLatestMigration' });
      });
    })();
  </script>
</body>
</html>`;
}

class RailsWorkbenchHomeViewProvider implements vscode.WebviewViewProvider {
	constructor(
		private readonly extensionUri: vscode.Uri,
		private readonly disposables: vscode.Disposable[],
	) {}

	resolveWebviewView(
		webviewView: vscode.WebviewView,
		_context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken,
	): void {
		webviewView.webview.options = {
			enableScripts: true,
			localResourceRoots: [this.extensionUri],
		};
		webviewView.webview.html = homeViewHtml(
			webviewView.webview,
			this.extensionUri,
		);

		const viewDisposables: vscode.Disposable[] = [];
		webviewView.webview.onDidReceiveMessage(
			(message: { type?: string }) => {
				if (message.type === 'openLatestMigration') {
					void vscode.commands.executeCommand(OPEN_LATEST_MIGRATION_CMD);
				}
			},
			undefined,
			viewDisposables,
		);
		webviewView.onDidDispose(() => {
			for (const d of viewDisposables) {
				d.dispose();
			}
		}, undefined, viewDisposables);
		this.disposables.push(...viewDisposables);
	}
}

export function registerActivityBarHomeView(
	context: vscode.ExtensionContext,
): void {
	const provider = new RailsWorkbenchHomeViewProvider(
		context.extensionUri,
		context.subscriptions,
	);
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(VIEW_ID, provider, {
			webviewOptions: {
				retainContextWhenHidden: true,
			},
		}),
		vscode.commands.registerCommand(OPEN_LATEST_MIGRATION_CMD, () =>
			openLatestMigration(),
		),
	);
}

export const registerActivityBar = registerActivityBarHomeView;
