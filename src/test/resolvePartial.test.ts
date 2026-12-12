import * as assert from 'node:assert';
import * as path from 'node:path';
import {
	collectPartialFilenames,
	exactPartialPath,
	isMatchingPartialFile,
	normalizePartialBasename,
	partialFilePaths,
	resolvePartialLocation,
} from '../partials/resolvePartial';
import {
	environmentRbPath,
	railsRootCandidates,
} from '../rails/railsRoot';

suite('resolvePartial', () => {
	const railsRoot = path.join('/app', 'myapp');
	const viewFile = path.join(
		railsRoot,
		'app',
		'views',
		'products',
		'index.html.erb',
	);

	test('normalizePartialBasename strips leading underscore', () => {
		assert.strictEqual(normalizePartialBasename('_form'), 'form');
		assert.strictEqual(normalizePartialBasename('form'), 'form');
	});

	test('absolute partial path under app/views', () => {
		const location = resolvePartialLocation(
			viewFile,
			railsRoot,
			'admin/areas/form',
		);
		assert.ok(location);
		assert.strictEqual(
			location.directory,
			path.join(railsRoot, 'app', 'views', 'admin', 'areas'),
		);
		assert.strictEqual(location.basename, 'form');
	});

	test('relative partial resolves beside current template', () => {
		const location = resolvePartialLocation(viewFile, railsRoot, 'form');
		assert.ok(location);
		assert.strictEqual(location.directory, path.dirname(viewFile));
		assert.strictEqual(location.basename, 'form');
	});

	test('does not duplicate underscore in basename segment', () => {
		const location = resolvePartialLocation(
			viewFile,
			railsRoot,
			'shared/_menu',
		);
		assert.ok(location);
		assert.strictEqual(location.basename, 'menu');
	});

	test('rejects path traversal outside app/views', () => {
		assert.strictEqual(
			resolvePartialLocation(viewFile, railsRoot, '../../etc/passwd'),
			null,
		);
		assert.strictEqual(
			resolvePartialLocation(viewFile, railsRoot, '../../../secret'),
			null,
		);
	});

	test('rejects relative resolve when current file is outside rails root', () => {
		assert.strictEqual(
			resolvePartialLocation(
				path.join('/elsewhere', 'index.html.erb'),
				railsRoot,
				'form',
			),
			null,
		);
	});

	test('matches locale and variant filenames', () => {
		const ext = ['html.erb'];
		assert.strictEqual(
			isMatchingPartialFile('_form.html.erb', 'form', ext),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_form.en.html.erb', 'form', ext),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_form.pt-BR.html.erb', 'form', ext),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_form.html+phone.erb', 'form', ext),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_other.html.erb', 'form', ext),
			false,
		);
	});

	test('collectPartialFilenames returns all variants', () => {
		const entries = [
			'_form.html.erb',
			'_form.en.html.erb',
			'_form.html+mobile.erb',
			'index.html.erb',
		];
		const names = collectPartialFilenames(entries, 'form', ['html.erb']);
		assert.deepStrictEqual(names, [
			'_form.en.html.erb',
			'_form.html+mobile.erb',
			'_form.html.erb',
		]);
	});

	test('exactPartialPath and partialFilePaths', () => {
		const dir = path.join('/app', 'views');
		assert.strictEqual(
			exactPartialPath(dir, 'form', 'html.erb'),
			path.join(dir, '_form.html.erb'),
		);
		assert.deepStrictEqual(
			partialFilePaths(dir, ['_form.html.erb']),
			[path.join(dir, '_form.html.erb')],
		);
	});

	test('rejects unknown partial prefix', () => {
		assert.strictEqual(
			isMatchingPartialFile('form.html.erb', 'form', ['html.erb']),
			false,
		);
	});

	test('locale variant with format handler extension', () => {
		assert.strictEqual(
			isMatchingPartialFile(
				'_card.en.html+phone.erb',
				'card',
				['html+phone.erb'],
			),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_card.html+print.erb', 'card', ['html+print.erb']),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_card.en.html+phone.erb', 'card', ['html.erb']),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_card.html.erb', 'card', ['xml', 'html.erb']),
			true,
		);
		assert.strictEqual(
			isMatchingPartialFile('_card.pdf.erb', 'card', ['erb']),
			false,
		);
	});
});

suite('railsRootCandidates', () => {
	test('walks upward from nested view path', () => {
		const view = path.join('/app', 'repo', 'app', 'views', 'home', 'index.html.erb');
		const candidates = railsRootCandidates(path.dirname(view));
		assert.strictEqual(candidates[0], path.join('/app', 'repo', 'app', 'views', 'home'));
		assert.ok(candidates.includes(path.join('/app', 'repo')));
		assert.strictEqual(
			environmentRbPath(path.join('/app', 'repo')),
			path.join('/app', 'repo', 'config', 'environment.rb'),
		);
	});
});
