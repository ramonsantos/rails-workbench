import * as path from 'node:path';

export function controllerRbPath(railsRoot: string, controller: string): string {
	const segments = controller.split('/').filter((part) => part.length > 0);
	const fileName = `${segments.pop() ?? controller}_controller.rb`;
	return path.join(railsRoot, 'app', 'controllers', ...segments, fileName);
}
