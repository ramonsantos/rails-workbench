import * as path from 'node:path';
import { escapeRegex } from '../shared/escapeRegex';
import { isPathInside } from '../shared/pathConfine';

export interface PartialResolution {
	directory: string;
	basename: string;
}

export function normalizePartialBasename(segment: string): string {
	const base = path.basename(segment);
	return base.startsWith('_') ? base.slice(1) : base;
}

/**
 * Maps a Rails partial name to the directory and logical basename used in filenames (`_name.ext`).
 * Returns null when the resolved directory would escape the Rails app / current template tree.
 */
export function resolvePartialLocation(
	currentFilePath: string,
	railsRoot: string,
	partialName: string,
): PartialResolution | null {
	const logicalName = normalizePartialBasename(partialName);
	if (partialName.includes('/')) {
		const dir = path.dirname(partialName);
		const directory = path.resolve(railsRoot, 'app', 'views', dir);
		const viewsRoot = path.resolve(railsRoot, 'app', 'views');
		if (!isPathInside(viewsRoot, directory)) {
			return null;
		}
		return {
			directory,
			basename: logicalName,
		};
	}
	const directory = path.resolve(path.dirname(currentFilePath));
	const root = path.resolve(railsRoot);
	if (!isPathInside(root, directory)) {
		return null;
	}
	return {
		directory,
		basename: logicalName,
	};
}

export function exactPartialPath(
	directory: string,
	basename: string,
	extension: string,
): string {
	return path.join(directory, `_${basename}.${extension}`);
}

/**
 * Returns true when `filename` is the exact partial or a locale/variant of the same handler.
 */
export function isMatchingPartialFile(
	filename: string,
	basename: string,
	viewExtensions: readonly string[],
): boolean {
	if (!filename.startsWith(`_${basename}.`)) {
		return false;
	}
	for (const ext of viewExtensions) {
		if (filename === `_${basename}.${ext}`) {
			return true;
		}
		const extPattern = escapeRegex(ext);
		const localePattern = new RegExp(
			`^_${escapeRegex(basename)}\\.[a-z]{2}(?:-[a-zA-Z0-9]+)*\\.${extPattern}$`,
		);
		if (localePattern.test(filename)) {
			return true;
		}
		const dot = ext.indexOf('.');
		if (dot === -1) {
			continue;
		}
		const format = ext.slice(0, dot);
		const handler = ext.slice(dot + 1);
		const variantPattern = new RegExp(
			`^_${escapeRegex(basename)}\\.${escapeRegex(format)}\\+[a-zA-Z0-9_-]+\\.${escapeRegex(handler)}$`,
		);
		if (variantPattern.test(filename)) {
			return true;
		}
		const localeVariantPattern = new RegExp(
			`^_${escapeRegex(basename)}\\.[a-z]{2}(?:-[a-zA-Z0-9]+)*\\.${escapeRegex(format)}\\+[a-zA-Z0-9_-]+\\.${escapeRegex(handler)}$`,
		);
		if (localeVariantPattern.test(filename)) {
			return true;
		}
	}
	return false;
}

export function collectPartialFilenames(
	entries: readonly string[],
	basename: string,
	viewExtensions: readonly string[],
): string[] {
	const matches = entries.filter((name) =>
		isMatchingPartialFile(name, basename, viewExtensions),
	);
	return [...new Set(matches)].sort();
}

export function partialFilePaths(
	directory: string,
	filenames: readonly string[],
): string[] {
	return filenames.map((name) => path.join(directory, name));
}
