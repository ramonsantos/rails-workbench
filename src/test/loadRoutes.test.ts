import * as assert from 'node:assert';
import { EventEmitter } from 'node:events';
import type { ChildProcess } from 'node:child_process';
import * as vscode from 'vscode';
import {
	forceKillChildProcess,
	loadRoutesWithProgress,
	readRoutesCommandConfig,
	runRoutesCommand,
	runRoutesCommandWithConfig,
	type SpawnFn,
} from '../routes/loadRoutes';

type VscodeTest = typeof vscode & {
	__setConfig: (key: string, value: unknown) => void;
	__clearConfig: () => void;
	__setWorkspaceTrusted: (trusted: boolean) => void;
};

const vsc = vscode as VscodeTest;

function makeChild(
	onReady: (child: EventEmitter & { stdout: EventEmitter; stderr: EventEmitter; kill: (signal?: NodeJS.Signals) => boolean }) => void,
): ChildProcess {
	const child = new EventEmitter() as EventEmitter & {
		stdout: EventEmitter;
		stderr: EventEmitter;
		kill: (signal?: NodeJS.Signals) => boolean;
	};
	child.stdout = new EventEmitter();
	child.stderr = new EventEmitter();
	child.kill = (signal?: NodeJS.Signals) => {
		if (signal === 'SIGKILL') {
			child.emit('close', null);
		}
		return true;
	};
	queueMicrotask(() => onReady(child));
	return child as unknown as ChildProcess;
}

function fakeSpawnSuccess(): SpawnFn {
	return (() =>
		makeChild((child) => {
			child.stdout.emit(
				'data',
				'  products GET /products(.:format) products#index\n',
			);
			child.emit('close', 0);
		})) as SpawnFn;
}

suite('readRoutesCommandConfig', () => {
	test('uses workspace configuration', () => {
		vsc.__setConfig('rails-workbench.routes.command', 'bin/rails routes');
		vsc.__setConfig('rails-workbench.routes.workingDirectory', '/custom');
		const config = readRoutesCommandConfig('/rails/root');
		assert.strictEqual(config.command, 'bin/rails routes');
		assert.strictEqual(config.cwd, '/custom');
		vsc.__clearConfig();
	});

	test('falls back to rails root cwd', () => {
		const config = readRoutesCommandConfig('/rails/root');
		assert.strictEqual(config.cwd, '/rails/root');
	});
});

suite('runRoutesCommandWithConfig', () => {
	test('parses successful stdout', async () => {
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn: fakeSpawnSuccess() },
		);
		assert.strictEqual(result.ok, true);
		assert.ok(result.index.get('products'));
	});

	test('prefers stderr on non-zero exit', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stderr.emit('data', 'failed');
				child.emit('close', 2);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.stderr, 'failed');
	});

	test('handles non-zero exit', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stderr.emit('data', 'boom');
				child.emit('close', 1);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.ok, false);
		assert.match(result.stderr, /boom/);
	});

	test('handles spawn error event', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => child.emit('error', new Error('spawn failed')))) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.ok, false);
		assert.strictEqual(result.stderr, 'spawn failed');
	});

	test('times out', async () => {
		const spawnFn: SpawnFn = (() => makeChild(() => undefined)) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'slow', cwd: '/app' },
			undefined,
			{
				spawnFn,
				timeoutMs: 15,
				killEscalationMs: 5,
			},
		);
		assert.strictEqual(result.ok, false);
		assert.match(result.stderr, /Timed out/);
	});

	test('abort signal stops the command', async () => {
		const controller = new AbortController();
		const spawnFn: SpawnFn = (() => makeChild(() => undefined)) as SpawnFn;
		const promise = runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			controller.signal,
			{ spawnFn, timeoutMs: 60_000, killEscalationMs: 5 },
		);
		controller.abort();
		const result = await promise;
		assert.strictEqual(result.ok, false);
		assert.match(result.stderr, /Aborted/);
	});

	test('aborted before start', async () => {
		const controller = new AbortController();
		controller.abort();
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			controller.signal,
			{ spawnFn: fakeSpawnSuccess() },
		);
		assert.strictEqual(result.ok, false);
	});

	test('truncates oversized stdout', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stdout.emit('data', 'x'.repeat(50));
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn, maxOutputBytes: 10, timeoutMs: 60_000 },
		);
		assert.strictEqual(result.ok, false);
		assert.match(result.stderr, /stdout exceeded/);
	});

	test('ignores duplicate close after settle', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.emit('close', 0);
				child.emit('close', 0);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.ok, true);
	});

	test('caps stderr without stopping', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stderr.emit('data', 'warn '.repeat(20));
				child.stdout.emit('data', '  ok GET /(.:format) home#index\n');
				child.emit('close', 0);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn, maxOutputBytes: 8 },
		);
		assert.strictEqual(result.ok, false);
	});

	test('stops appending after stdout is full', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stdout.emit('data', '1234567890');
				child.stdout.emit('data', 'overflow');
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn, maxOutputBytes: 10, timeoutMs: 60_000 },
		);
		assert.strictEqual(result.ok, false);
		assert.match(result.stderr, /stdout exceeded/);
	});

	test('forceKillChildProcess tolerates kill errors', () => {
		const child = makeChild(() => undefined);
		child.kill = () => {
			throw new Error('gone');
		};
		forceKillChildProcess(child);
	});

	test('ignores duplicate finish calls', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.emit('close', 0);
				child.emit('error', new Error('late'));
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.ok, true);
	});

	test('continues when kill throws', async () => {
		const spawnFn: SpawnFn = (() => {
			const child = makeChild(() => undefined);
			const originalKill = child.kill.bind(child);
			child.kill = (signal?: NodeJS.Signals) => {
				if (signal === 'SIGTERM') {
					throw new Error('kill failed');
				}
				return originalKill(signal);
			};
			return child;
		}) as SpawnFn;
		const controller = new AbortController();
		const promise = runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			controller.signal,
			{ spawnFn, timeoutMs: 60_000, killEscalationMs: 5 },
		);
		controller.abort();
		assert.strictEqual((await promise).ok, false);
	});

	test('trims blank stderr on successful exit', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stderr.emit('data', '   \n');
				child.stdout.emit('data', '  ok GET / ok#index\n');
				child.emit('close', 0);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.stderr, '');
		assert.strictEqual(result.ok, true);
	});

	test('trims stderr on successful exit', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stderr.emit('data', '  warning \n');
				child.stdout.emit(
					'data',
					'  home GET /(.:format) home#index\n',
				);
				child.emit('close', 0);
			})) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.ok, true);
		assert.strictEqual(result.stderr, 'warning');
	});

	test('uses default spawn when spawnFn omitted', async () => {
		const result = await runRoutesCommandWithConfig({
			command: 'true',
			cwd: process.cwd(),
		});
		assert.strictEqual(result.ok, true);
	});

	test('uses exit code message when stderr empty', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => child.emit('close', 2))) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.stderr, 'Exit code 2');
	});

	test('formats unknown exit when close code is missing', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => child.emit('close', null))) as SpawnFn;
		const result = await runRoutesCommandWithConfig(
			{ command: 'routes', cwd: '/app' },
			undefined,
			{ spawnFn },
		);
		assert.strictEqual(result.stderr, 'Exit code unknown');
	});
});

suite('runRoutesCommand', () => {
	test('delegates to config reader', async () => {
		const result = await runRoutesCommand('/app', undefined, {
			spawnFn: fakeSpawnSuccess(),
		});
		assert.strictEqual(result.ok, true);
	});

	test('skips spawn when workspace is untrusted', async () => {
		vsc.__setWorkspaceTrusted(false);
		try {
			let spawned = false;
			const spawnFn: SpawnFn = (() => {
				spawned = true;
				return makeChild(() => undefined);
			}) as SpawnFn;
			const result = await runRoutesCommand('/app', undefined, { spawnFn });
			assert.strictEqual(result.ok, false);
			assert.strictEqual(spawned, false);
			assert.match(result.stderr, /not trusted/i);
		} finally {
			vsc.__setWorkspaceTrusted(true);
		}
	});
});

suite('loadRoutesWithProgress', () => {
	test('runs with default optional args', async () => {
		const spawnFn: SpawnFn = (() =>
			makeChild((child) => {
				child.stdout.emit('data', '  home GET /(.:format) home#index\n');
				child.emit('close', 0);
			})) as SpawnFn;
		const result = await loadRoutesWithProgress('/app', undefined, { spawnFn });
		assert.strictEqual(result.ok, true);
	});

	test('runs through withProgress', async () => {
		const outer = new AbortController();
		const result = await loadRoutesWithProgress(
			'/app',
			outer.signal,
			{ spawnFn: fakeSpawnSuccess() },
		);
		assert.strictEqual(result.ok, true);
		outer.abort();
	});

	test('aborts when outer signal fires during progress', async () => {
		const outer = new AbortController();
		const promise = loadRoutesWithProgress('/app', outer.signal, {
			spawnFn: (() => makeChild(() => undefined)) as SpawnFn,
		});
		outer.abort();
		const result = await promise;
		assert.strictEqual(result.ok, false);
	});
});
