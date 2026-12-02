import * as assert from 'node:assert';
import { findActionLine } from '../routes/findActionLine';

suite('findActionLine', () => {
	test('finds def action at line index', () => {
		const source = `# comment\n  def index\n  def show\n`;
		assert.strictEqual(findActionLine(source, 'show'), 2);
		assert.strictEqual(findActionLine(source, 'index'), 1);
	});

	test('returns -1 when missing', () => {
		assert.strictEqual(findActionLine('class Foo\nend\n', 'index'), -1);
	});

	test('word boundary avoids partial matches', () => {
		const source = '  def indexing\n';
		assert.strictEqual(findActionLine(source, 'index'), -1);
	});

	test('escapes dotted action names', () => {
		const source = '  def foo.bar\n';
		assert.strictEqual(findActionLine(source, 'foo.bar'), 0);
	});
});
