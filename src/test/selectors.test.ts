import * as assert from 'node:assert';
import {
	RUBY_AND_VIEW_SELECTORS,
	VIEW_SELECTORS,
} from '../shared/selectors';

suite('selectors', () => {
	test('exports document selectors', () => {
		assert.ok(RUBY_AND_VIEW_SELECTORS.length >= 4);
		assert.ok(VIEW_SELECTORS.length >= 3);
	});
});
