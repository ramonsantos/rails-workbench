import * as assert from 'node:assert';
import { segmentToSnake } from '../shared/stringCase';

suite('segmentToSnake', () => {
	test('camelCase and acronyms', () => {
		assert.strictEqual(segmentToSnake('AdminUser'), 'admin_user');
		assert.strictEqual(segmentToSnake('XMLParser'), 'xml_parser');
		assert.strictEqual(segmentToSnake('APIV2'), 'apiv2');
	});
});
