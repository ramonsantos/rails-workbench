import * as path from 'node:path';
import { segmentToSnake } from '../shared/stringCase';

/** `Account` → `app/models/account.rb`; `Admin::User` → `app/models/admin/user.rb`. */
export function modelClassToRelativePath(modelClass: string): string {
	const segments = modelClass.split('::').map(segmentToSnake);
	const fileName = `${segments.pop()!}.rb`;
	return path.join('app', 'models', ...segments, fileName);
}

export function resolveModelFilePath(
	railsRoot: string,
	modelClass: string,
): string {
	return path.join(railsRoot, modelClassToRelativePath(modelClass));
}
