import * as assert from 'node:assert';
import { classify, classifyAssociationName, tableize } from '../rails/inflect';

suite('inflect', () => {
	test('tableize model names', () => {
		assert.strictEqual(tableize('User'), 'users');
		assert.strictEqual(tableize('Article'), 'articles');
	});

	test('tableize irregular plural', () => {
		assert.strictEqual(tableize('Person'), 'people');
	});

	test('classify table names', () => {
		assert.strictEqual(classify('users'), 'User');
		assert.strictEqual(classify('people'), 'Person');
	});

	test('classify association names', () => {
		assert.strictEqual(classifyAssociationName('articles'), 'Article');
		assert.strictEqual(classifyAssociationName('blog_posts'), 'BlogPost');
	});

	test('tableize namespaced class', () => {
		assert.strictEqual(tableize('Admin::User'), 'users');
	});

	test('pluralize consonant y and suffix rules', () => {
		assert.strictEqual(tableize('Category'), 'categories');
		assert.strictEqual(tableize('Box'), 'boxes');
		assert.strictEqual(tableize('Dish'), 'dishes');
	});

	test('singularize edge cases', () => {
		assert.strictEqual(classify('categories'), 'Category');
		assert.strictEqual(classify('addresses'), 'Address');
		assert.strictEqual(classify('series'), 'Sery');
	});
});
