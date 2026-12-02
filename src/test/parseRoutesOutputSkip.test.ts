import * as assert from 'node:assert';
import { shouldSkipRoutesLine } from '../routes/parseRoutesOutput';

suite('shouldSkipRoutesLine', () => {
	test('skips empty and engine rows', () => {
		assert.strictEqual(shouldSkipRoutesLine('   '), true);
		assert.strictEqual(
			shouldSkipRoutesLine('Routes for MissionControl::Jobs::Engine:'),
			true,
		);
		assert.strictEqual(
			shouldSkipRoutesLine('        Prefix Verb URI Pattern'),
			true,
		);
	});
});
