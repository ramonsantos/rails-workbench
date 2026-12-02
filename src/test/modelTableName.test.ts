import * as assert from 'node:assert';
import { modelClassCandidatesFromTable, tableNameForModelClass } from '../schema/modelTableName';
import { modelClassToRelativePath } from '../models/resolveModelPath';
import * as path from 'node:path';

suite('modelTableName', () => {
	test('tableNameForModelClass flat', () => {
		assert.strictEqual(tableNameForModelClass('User'), 'users');
	});

	test('tableNameForModelClass namespaced', () => {
		assert.strictEqual(tableNameForModelClass('Admin::User'), 'admin_users');
	});

	test('modelClassCandidatesFromTable includes flat and namespaced paths', () => {
		const candidates = modelClassCandidatesFromTable('admin_users');
		assert.ok(candidates.includes('AdminUser'));
		assert.ok(candidates.includes('Admin::User'));

		const paths = candidates.map((c) => modelClassToRelativePath(c));
		assert.ok(paths.includes(path.join('app', 'models', 'admin_user.rb')));
		assert.ok(paths.includes(path.join('app', 'models', 'admin', 'user.rb')));
	});

	test('pluralizeWord branches', () => {
		assert.strictEqual(tableNameForModelClass('Category'), 'categories');
		assert.strictEqual(tableNameForModelClass('Bus'), 'buses');
		assert.strictEqual(tableNameForModelClass('Box'), 'boxes');
	});

	test('singularizeTableSegment via candidates', () => {
		const candidates = modelClassCandidatesFromTable('admin_categories');
		assert.ok(candidates.includes('AdminCategory'));
	});

	test('handles ees and es suffix segments', () => {
		assert.strictEqual(tableNameForModelClass('Article'), 'articles');
		const fromSeries = modelClassCandidatesFromTable('product_series');
		assert.ok(fromSeries.length > 0);
		const adminArticles = modelClassCandidatesFromTable('admin_articles');
		assert.ok(adminArticles.includes('AdminArticle'));
		const productSeries = modelClassCandidatesFromTable('product_series');
		assert.ok(productSeries.includes('ProductSery'));
		assert.ok(modelClassCandidatesFromTable('team_addresses').length > 1);
		assert.ok(modelClassCandidatesFromTable('shop_lenses').length > 1);
		assert.ok(
			modelClassCandidatesFromTable('admin_user').includes('AdminUser'),
		);
		assert.ok(
			modelClassCandidatesFromTable('product_data').includes('ProductData'),
		);
		// Cover singularize of "...ees" table segments (e.g. attendees → Attendee)
		const attendees = modelClassCandidatesFromTable('event_attendees');
		assert.ok(attendees.includes('EventAttendee'));
	});
});
