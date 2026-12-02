import * as assert from 'node:assert';
import { inferModelClassFromSymbol } from '../models/inferModelClass';

suite('inferModelClassFromSymbol', () => {
	test('delegates to classifyAssociationName', () => {
		assert.strictEqual(inferModelClassFromSymbol('articles'), 'Article');
		assert.strictEqual(
			inferModelClassFromSymbol('article_tags'),
			'ArticleTag',
		);
	});
});
