import * as assert from 'node:assert';
import { isModelFile } from '../rails/isModelFile';

suite('isModelFile', () => {
	test('matches app/models ruby files', () => {
		assert.strictEqual(
			isModelFile('/app/myapp/app/models/user.rb'),
			true,
		);
		assert.strictEqual(isModelFile('/app/myapp/app/models/admin/user.rb'), true);
	});

	test('rejects other paths', () => {
		assert.strictEqual(isModelFile('/app/myapp/app/controllers/users_controller.rb'), false);
		assert.strictEqual(isModelFile('/tmp/user.rb'), false);
	});
});
