import { spawn, type ChildProcess } from 'node:child_process';
import * as vscode from 'vscode';
import { parseRoutesOutput } from './parseRoutesOutput';
import type { RouteIndex } from './routeTypes';

const CONFIG_COMMAND = 'routes.command';
const CONFIG_CWD = 'routes.workingDirectory';
const DEFAULT_COMMAND = 'bundle exec rails routes';
const LOAD_TIMEOUT_MS = 30_000;
const KILL_ESCALATION_MS = 2_000;
const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

export interface RoutesLoadResult {
	index: RouteIndex;
	stderr: string;
	ok: boolean;
}

export interface RoutesCommandConfig {
	command: string;
	cwd: string;
}

export type SpawnFn = typeof spawn;

export interface RunRoutesCommandDeps {
	spawnFn?: SpawnFn;
	timeoutMs?: number;
	killEscalationMs?: number;
	maxOutputBytes?: number;
	now?: () => number;
}

function routesCommand(): string {
	return vscode.workspace
		.getConfiguration('rails-workbench')
		.get<string>(CONFIG_COMMAND, DEFAULT_COMMAND);
}

function routesWorkingDirectory(railsRoot: string): string {
	const configured = vscode.workspace
		.getConfiguration('rails-workbench')
		.get<string>(CONFIG_CWD, '')
		.trim();
	return configured.length > 0 ? configured : railsRoot;
}

export function readRoutesCommandConfig(railsRoot: string): RoutesCommandConfig {
	return {
		command: routesCommand(),
		cwd: routesWorkingDirectory(railsRoot),
	};
}

function appendCapped(
	current: string,
	chunk: Buffer | string,
	maxBytes: number,
): { text: string; truncated: boolean } {
	const addition = chunk.toString();
	if (current.length >= maxBytes) {
		return { text: current, truncated: true };
	}
	const room = maxBytes - current.length;
	if (addition.length <= room) {
		return { text: current + addition, truncated: false };
	}
	return { text: current + addition.slice(0, room), truncated: true };
}

/** @internal Exported for unit tests covering SIGKILL escalation. */
export function forceKillChildProcess(child: ChildProcess): void {
	try {
		child.kill('SIGKILL');
	} catch {
		// process may already be gone
	}
}

/**
 * Runs the configured routes command and parses stdout.
 * Pure enough for unit tests when `deps.spawnFn` and config are injected.
 */
export function runRoutesCommandWithConfig(
	config: RoutesCommandConfig,
	signal?: AbortSignal,
	deps: RunRoutesCommandDeps = {},
): Promise<RoutesLoadResult> {
	const spawnFn = deps.spawnFn ?? spawn;
	const timeoutMs = deps.timeoutMs ?? LOAD_TIMEOUT_MS;
	const killEscalationMs = deps.killEscalationMs ?? KILL_ESCALATION_MS;
	const maxOutputBytes = deps.maxOutputBytes ?? MAX_OUTPUT_BYTES;

	return new Promise((resolve) => {
		const child = spawnFn(config.command, {
			cwd: config.cwd,
			shell: true,
			env: { ...process.env },
		});

		let stdout = '';
		let stderr = '';
		let settled = false;
		let killEscalation: ReturnType<typeof setTimeout> | undefined;

		const finish = (result: RoutesLoadResult): void => {
			if (settled) {
				return;
			}
			settled = true;
			clearTimeout(timeout);
			if (killEscalation !== undefined) {
				clearTimeout(killEscalation);
				killEscalation = undefined;
			}
			signal?.removeEventListener('abort', onAbort);
			resolve(result);
		};

		const requestStop = (reason: string): void => {
			try {
				child.kill('SIGTERM');
			} catch {
				// ignore
			}
			killEscalation = setTimeout(
				() => forceKillChildProcess(child),
				killEscalationMs,
			);
			finish({
				index: new Map(),
				stderr: reason,
				ok: false,
			});
		};

		const timeout = setTimeout(() => {
			requestStop(`Timed out after ${timeoutMs}ms: ${config.command}`);
		}, timeoutMs);

		const onAbort = (): void => {
			requestStop(`Aborted: ${config.command}`);
		};

		if (signal?.aborted) {
			requestStop(`Aborted: ${config.command}`);
			return;
		}
		signal?.addEventListener('abort', onAbort);

		child.stdout?.on('data', (chunk: Buffer | string) => {
			const next = appendCapped(stdout, chunk, maxOutputBytes);
			stdout = next.text;
			if (next.truncated) {
				requestStop(`stdout exceeded ${maxOutputBytes} bytes`);
			}
		});
		child.stderr?.on('data', (chunk: Buffer | string) => {
			const next = appendCapped(stderr, chunk, maxOutputBytes);
			stderr = next.text;
		});

		child.on('error', (error) => {
			finish({
				index: new Map(),
				stderr: error.message,
				ok: false,
			});
		});

		child.on('close', (code) => {
			if (settled) {
				return;
			}
			if (code !== 0) {
				finish({
					index: new Map(),
					stderr: stderr || `Exit code ${code ?? 'unknown'}`,
					ok: false,
				});
				return;
			}
			finish({
				index: parseRoutesOutput(stdout),
				stderr: stderr.trim(),
				ok: true,
			});
		});
	});
}

export function runRoutesCommand(
	railsRoot: string,
	signal?: AbortSignal,
	deps?: RunRoutesCommandDeps,
): Promise<RoutesLoadResult> {
	if (!vscode.workspace.isTrusted) {
		return Promise.resolve({
			index: new Map(),
			stderr:
				'Workspace is not trusted; routes command was not executed.',
			ok: false,
		});
	}
	return runRoutesCommandWithConfig(
		readRoutesCommandConfig(railsRoot),
		signal,
		deps,
	);
}

export async function loadRoutesWithProgress(
	railsRoot: string,
	signal?: AbortSignal,
	deps?: RunRoutesCommandDeps,
): Promise<RoutesLoadResult> {
	return vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Window,
			title: 'Loading Rails routes',
			cancellable: true,
		},
		async (_progress, token) => {
			const combined = new AbortController();
			const onTokenCancel = token.onCancellationRequested(() =>
				combined.abort(),
			);
			const onOuterAbort = (): void => combined.abort();
			signal?.addEventListener('abort', onOuterAbort);
			try {
				return await runRoutesCommand(railsRoot, combined.signal, deps);
			} finally {
				onTokenCancel.dispose();
				signal?.removeEventListener('abort', onOuterAbort);
			}
		},
	);
}
