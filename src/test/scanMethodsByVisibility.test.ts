import * as assert from 'node:assert';
import {
	isValidHexColor,
	parseOptionalMethodColor,
	scanMethodsByVisibility,
} from '../methodVisibility/scanMethodsByVisibility';

function names(
	source: string,
	visibility: 'public' | 'private' | 'protected' = 'public',
): string[] {
	const ranges = scanMethodsByVisibility(source)[visibility];
	return ranges.map((r) => source.slice(r.start, r.end));
}

suite('scanMethodsByVisibility', () => {
	test('defs before private are public', () => {
		const source = `class Foo
  def visible
  end
  private
  def hidden
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['visible']);
		assert.deepStrictEqual(names(source, 'private'), ['hidden']);
	});

	test('protected section', () => {
		const source = `class Foo
  def open
  end
  protected
  def guarded
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['open']);
		assert.deepStrictEqual(names(source, 'protected'), ['guarded']);
	});

	test('public restores following defs', () => {
		const source = `class Foo
  private
  def hidden
  end
  public
  def visible_again
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['visible_again']);
		assert.deepStrictEqual(names(source, 'private'), ['hidden']);
	});

	test('inline private def does not affect next def', () => {
		const source = `class Foo
  private def secret
  end
  def open
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['open']);
		assert.deepStrictEqual(names(source, 'private'), ['secret']);
	});

	test('inline public def under private default', () => {
		const source = `class Foo
  private
  public def forced
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['forced']);
	});

	test('singleton class is class-like', () => {
		const source = `class Foo
  class << self
    def config
    end
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['config']);
	});

	test('def self.foo highlights foo', () => {
		const source = `class Foo
  def self.bar
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['bar']);
	});

	test('nested class resets to public', () => {
		const source = `class Outer
  private
  def outer_hidden
  end
  class Inner
    def inner_public
    end
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['inner_public']);
		assert.deepStrictEqual(names(source, 'private'), ['outer_hidden']);
	});

	test('private inside method body does not affect class defs', () => {
		const source = `class Foo
  def wrapper
    private
  end
  def after_wrapper
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), [
			'wrapper',
			'after_wrapper',
		]);
	});

	test('comment private does not change visibility', () => {
		const source = `class Foo
  def one
  end
  # private
  def two
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['one', 'two']);
	});

	test('string containing private does not change visibility', () => {
		const source = `class Foo
  MSG = "private"
  def still_public
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['still_public']);
	});

	test('module behaves like class', () => {
		const source = `module M
  def api
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['api']);
	});

	test('top-level def is ignored', () => {
		const source = `def global
end`;
		assert.deepStrictEqual(scanMethodsByVisibility(source).public, []);
	});

	test('nested def inside method is ignored', () => {
		const source = `class Foo
  def outer
    def inner
    end
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['outer']);
	});

	test('single-quoted strings hide comment markers', () => {
		const source = `class Foo
  x = 'foo # bar'
  def visible
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['visible']);
	});

	test('ignores visibility keywords inside strings and escapes', () => {
		const source = `class Foo
  msg = "private \\n other"
  def still_ok
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['still_ok']);
	});

	test('tracks block openings as stack frames', () => {
		const source = `class Foo
  def alpha
    if true
      def ignored
      end
    end
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['alpha']);
	});

	test('unless end does not close method early before following public and private', () => {
		const source = `class Foo
  def create
    if ready?
      return
    end
    unless complete?
      return
    end
  rescue StandardError
    nil
  end
  def excuse
  end
  private
  def set_record
    return if done?
  end
  def covered?
    true
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['create', 'excuse']);
		assert.deepStrictEqual(names(source, 'private'), [
			'set_record',
			'covered?',
		]);
	});

	test('postfix return unless does not change following def', () => {
		const source = `class Foo
  def first
    return unless ready?
  end
  def second
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['first', 'second']);
	});

	test('one-line def end keeps following public and private methods', () => {
		const source = `class Foo
  def show; end
  def new; end
  def create
    save
  end
  private
  def set_record
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), [
			'show',
			'new',
			'create',
		]);
		assert.deepStrictEqual(names(source, 'private'), ['set_record']);
	});

	test('one-line def end under protected section', () => {
		const source = `class Foo
  protected
  def guarded; end
  def also_guarded
  end
end`;
		assert.deepStrictEqual(names(source, 'protected'), [
			'guarded',
			'also_guarded',
		]);
	});

	test('one-line def end under private section', () => {
		const source = `class Foo
  private
  def hidden; end
  def also_hidden
  end
end`;
		assert.deepStrictEqual(names(source, 'private'), [
			'hidden',
			'also_hidden',
		]);
	});

	test('one-line def with args or body and self receiver', () => {
		const source = `class Foo
  def self.show; end
  def show(id); @ready = true; end
  def after
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), [
			'show',
			'show',
			'after',
		]);
	});

	test('semicolon inside string braces brackets or parens does not close method early', () => {
		const source = `class Foo
  def first
    msg = "a; b"
    hash = { a: 1; b: 2 }
    arr = [1; 2]
    call(1; 2)
    stray = )
  end
  def second
  end
end`;
		assert.deepStrictEqual(names(source, 'public'), ['first', 'second']);
	});

});

suite('parseOptionalMethodColor', () => {
	test('empty uses theme default', () => {
		assert.strictEqual(parseOptionalMethodColor(''), undefined);
		assert.strictEqual(parseOptionalMethodColor(undefined), undefined);
		assert.strictEqual(parseOptionalMethodColor('   '), undefined);
	});

	test('accepts valid hex', () => {
		assert.strictEqual(parseOptionalMethodColor('#AABBCC'), '#AABBCC');
		assert.strictEqual(parseOptionalMethodColor('  #abc  '), '#abc');
	});

	test('invalid hex does not highlight', () => {
		assert.strictEqual(parseOptionalMethodColor('red'), undefined);
	});

	test('isValidHexColor', () => {
		assert.strictEqual(isValidHexColor('#123456'), true);
		assert.strictEqual(isValidHexColor('#12G'), false);
	});
});
