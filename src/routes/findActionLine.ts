import { escapeRegex } from '../shared/escapeRegex';

/** Returns 0-based line index of `def action`, or -1 if not found. */
export function findActionLine(source: string, action: string): number {
	const pattern = new RegExp(`^\\s*def\\s+${escapeRegex(action)}\\b`);
	const lines = source.split(/\r?\n/);
	for (let line = 0; line < lines.length; line++) {
		if (pattern.test(lines[line])) {
			return line;
		}
	}
	return -1;
}
