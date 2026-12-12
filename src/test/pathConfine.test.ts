import * as assert from 'node:assert';
import * as path from 'node:path';
import { isPathInside } from '../shared/pathConfine';

suite('isPathInside', () => {
	test('accepts nested paths', () => {
		const parent = path.join('/app', 'views');
		assert.strictEqual(
			isPathInside(parent, path.join(parent, 'users', 'show.html.erb')),
			true,
		);
	});

	test('accepts the parent itself', () => {
		const parent = path.join('/app', 'views');
		assert.strictEqual(isPathInside(parent, parent), true);
	});

	test('rejects traversal outside parent', () => {
		const parent = path.join('/app', 'views');
		assert.strictEqual(
			isPathInside(parent, path.join(parent, '..', '..', 'etc')),
			false,
		);
	});
});
