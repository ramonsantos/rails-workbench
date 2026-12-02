import * as assert from 'node:assert';
import { escapeRegex } from '../shared/escapeRegex';

suite('escapeRegex', () => {
	test('escapes metacharacters', () => {
		assert.strictEqual(escapeRegex('a.b*c?'), 'a\\.b\\*c\\?');
		assert.strictEqual(escapeRegex('($)'), '\\(\\$\\)');
	});
});
