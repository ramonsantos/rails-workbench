import * as path from 'node:path';
import { isPathInside } from '../shared/pathConfine';
import { segmentToSnake } from '../shared/stringCase';

/** `Account` → `app/models/account.rb`; `Admin::User` → `app/models/admin/user.rb`. */
export function modelClassToRelativePath(modelClass: string): string {
	const segments = modelClass.split('::').map(segmentToSnake);
	const fileName = `${segments.pop()!}.rb`;
	return path.join('app', 'models', ...segments, fileName);
}

/**
 * Absolute model path under `railsRoot`, or null when the class name would
 * resolve outside `app/models` (e.g. `..` segments).
 */
export function resolveModelFilePath(
	railsRoot: string,
	modelClass: string,
): string | null {
	const relative = modelClassToRelativePath(modelClass);
	const modelsRoot = path.resolve(railsRoot, 'app', 'models');
	const full = path.resolve(railsRoot, relative);
	if (!isPathInside(modelsRoot, full)) {
		return null;
	}
	return full;
}
