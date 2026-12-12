import * as path from 'node:path';

/**
 * Returns true when `candidate` resolves to a path inside `parentDir`
 * (or equal to it). Uses path.resolve so `..` segments are normalized.
 */
export function isPathInside(parentDir: string, candidate: string): boolean {
	const parent = path.resolve(parentDir);
	const resolved = path.resolve(candidate);
	if (resolved === parent) {
		return true;
	}
	const relative = path.relative(parent, resolved);
	return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}
