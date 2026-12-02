import * as assert from 'node:assert';
import {
	findClassDeclarationLine,
	parseExplicitTableName,
	parseModelDeclarationAtPosition,
	parsePrimaryModelClass,
} from '../schema/parseModelDeclaration';

suite('parseModelDeclarationAtPosition', () => {
	test('class name at cursor', () => {
		const line = 'class User < ApplicationRecord';
		const match = parseModelDeclarationAtPosition(line, line.indexOf('User'));
		assert.ok(match);
		assert.strictEqual(match.className, 'User');
	});

	test('namespaced class', () => {
		const line = 'class Admin::User < ApplicationRecord';
		const match = parseModelDeclarationAtPosition(line, line.indexOf('Admin'));
		assert.ok(match);
		assert.strictEqual(match.className, 'Admin::User');
	});

	test('ApplicationRecord does not navigate', () => {
		const line = 'class ApplicationRecord < ActiveRecord::Base';
		assert.strictEqual(
			parseModelDeclarationAtPosition(line, line.indexOf('ApplicationRecord')),
			null,
		);
	});

	test('explicit table_name', () => {
		const source = `class Legacy < ApplicationRecord
  self.table_name = "legacy_articles"
end`;
		assert.strictEqual(parseExplicitTableName(source), 'legacy_articles');
	});


	test('cursor outside class name', () => {
		const line = 'class User < ApplicationRecord';
		assert.strictEqual(parseModelDeclarationAtPosition(line, 0), null);
	});

	test('ActiveRecord::Base does not navigate', () => {
		const line = 'class User < ActiveRecord::Base';
		assert.strictEqual(
			parseModelDeclarationAtPosition(line, line.indexOf('ActiveRecord')),
			null,
		);
	});

	test('returns null on non-class lines', () => {
		assert.strictEqual(parseModelDeclarationAtPosition('module Foo', 0), null);
	});

	test('findClassDeclarationLine and parsePrimaryModelClass', () => {
		const source = `class ApplicationRecord < ActiveRecord::Base
end
class User < ApplicationRecord
end`;
		assert.strictEqual(findClassDeclarationLine(source, 'User'), 2);
		assert.strictEqual(findClassDeclarationLine(source, 'Missing'), undefined);
		assert.strictEqual(parsePrimaryModelClass(source), 'User');
	});

	test('parsePrimaryModelClass returns undefined when only bases', () => {
		const source = `class ApplicationRecord < ActiveRecord::Base
end`;
		assert.strictEqual(parsePrimaryModelClass(source), undefined);
	});
});
