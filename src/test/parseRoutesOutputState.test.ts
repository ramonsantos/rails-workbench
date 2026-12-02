import * as assert from 'node:assert';
import { parseRoutesOutput } from '../routes/parseRoutesOutput';

suite('parseRoutesOutput internal state', () => {
	test('ignores continuation when helper record is missing from map', () => {
		const map = new Map();
		map.set('stale', {
			methods: new Set(['GET']),
			actions: new Set(['index']),
			params: [],
			controller: 'products',
			url: '/products',
		});
		map.delete('stale');
		const index = parseRoutesOutput(
			`                 POST /products(.:format) products#create`,
			{ map, lastHelper: 'stale' },
		);
		assert.strictEqual(index.size, 0);
	});
});
