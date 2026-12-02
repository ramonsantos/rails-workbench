import * as assert from 'node:assert';
import { parseAssociationAtPosition } from '../models/parseAssociation';

function at(line: string, token: string): number {
	return line.indexOf(token);
}

suite('parseAssociationAtPosition', () => {
	test('infers model from singular association name', () => {
		const line = '  belongs_to :account';
		const match = parseAssociationAtPosition(line, at(line, 'account'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Account');
	});

	test('infers plural association name', () => {
		const line = '  has_many :articles';
		const match = parseAssociationAtPosition(line, at(line, 'articles'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Article');
	});

	test('class_name overrides association name target', () => {
		const line = "  belongs_to :account, class_name: 'ApiSession'";
		const onName = parseAssociationAtPosition(line, at(line, 'account'));
		assert.ok(onName);
		assert.strictEqual(onName.modelClass, 'ApiSession');

		const onClassName = parseAssociationAtPosition(
			line,
			at(line, 'ApiSession'),
		);
		assert.ok(onClassName);
		assert.strictEqual(onClassName.modelClass, 'ApiSession');
	});

	test('class_name constant syntax', () => {
		const line = '  has_one :profile, class_name: Account';
		const match = parseAssociationAtPosition(line, at(line, 'Account'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Account');
	});

	test('namespaced class_name', () => {
		const line = '  belongs_to :user, class_name: "Admin::User"';
		const match = parseAssociationAtPosition(line, at(line, 'Admin'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Admin::User');
	});

	test('through resolves join model separately from association name', () => {
		const line =
			'  has_many :tags, through: :article_tags';
		const onTags = parseAssociationAtPosition(line, at(line, 'tags'));
		assert.ok(onTags);
		assert.strictEqual(onTags.modelClass, 'Tag');

		const onThrough = parseAssociationAtPosition(
			line,
			at(line, 'article_tags'),
		);
		assert.ok(onThrough);
		assert.strictEqual(onThrough.modelClass, 'ArticleTag');
	});

	test('source infers without source_type', () => {
		const line = '  has_many :notes, through: :links, source: :author_notes';
		const match = parseAssociationAtPosition(line, at(line, 'author_notes'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'AuthorNote');
	});

	test('source_type constant syntax', () => {
		const line = '  has_many :notes, source_type: Author';
		const match = parseAssociationAtPosition(line, at(line, 'Author'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Author');
	});

	test('source uses source_type when present', () => {
		const line =
			"  has_many :notes, through: :links, source: :author_notes, source_type: 'Author'";
		const onSource = parseAssociationAtPosition(
			line,
			at(line, 'author_notes'),
		);
		assert.ok(onSource);
		assert.strictEqual(onSource.modelClass, 'Author');

		const onSourceType = parseAssociationAtPosition(
			line,
			at(line, 'Author'),
		);
		assert.ok(onSourceType);
		assert.strictEqual(onSourceType.modelClass, 'Author');
	});

	test('has_and_belongs_to_many', () => {
		const line = '  has_and_belongs_to_many :tags';
		const match = parseAssociationAtPosition(line, at(line, 'tags'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Tag');
	});

	test('polymorphic association name does not navigate', () => {
		const line = '  belongs_to :authenticatable, polymorphic: true';
		assert.strictEqual(
			parseAssociationAtPosition(line, at(line, 'authenticatable')),
			null,
		);
	});

	test('polymorphic still allows class_name navigation', () => {
		const line =
			"  belongs_to :authenticatable, polymorphic: true, class_name: 'User'";
		const match = parseAssociationAtPosition(line, at(line, 'User'));
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'User');
	});

	test('ignores non-model options like dependent', () => {
		const line = '  has_many :invoices, dependent: :destroy';
		assert.strictEqual(
			parseAssociationAtPosition(line, at(line, 'dependent')),
			null,
		);
	});

	test('does not append next line when call already closed', () => {
		const line = '  has_many :items)';
		const next = '           through: :join_items';
		assert.strictEqual(
			parseAssociationAtPosition(line, line.indexOf('join_items'), {
				nextLine: next,
			}),
			null,
		);
	});

	test('macro continues on next line', () => {
		const line = '  has_many :lines,';
		const next = '           class_name: "Admin::Line"';
		const match = parseAssociationAtPosition(line, line.indexOf('lines'), {
			nextLine: next,
		});
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'Admin::Line');
	});

	test('skips quoted class_name duplicate constant match', () => {
		const line = `  belongs_to :store, class_name: 'Shop', class_name: Shop`;
		const onQuoted = parseAssociationAtPosition(line, line.indexOf('Shop'));
		assert.ok(onQuoted);
		assert.strictEqual(onQuoted.modelClass, 'Shop');
	});

	test('returns null when call text lacks association macro', () => {
		const line = '  validates :name';
		assert.strictEqual(parseAssociationAtPosition(line, line.indexOf('name')), null);
	});

	test('continuation without macro on previous line uses next line only when open', () => {
		const line = '           through: :join_rows';
		assert.strictEqual(
			parseAssociationAtPosition(line, line.indexOf('join_rows'), {
				previousLine: '# comment',
			}),
			null,
		);
	});

	test('continuation line with through on next line', () => {
		const line1 = '  has_many :items,';
		const line2 = '         through: :order_items';
		const match = parseAssociationAtPosition(line2, at(line2, 'order_items'), {
			previousLine: line1,
		});
		assert.ok(match);
		assert.strictEqual(match.modelClass, 'OrderItem');
	});
});
