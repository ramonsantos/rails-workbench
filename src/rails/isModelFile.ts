const MODEL_FILE = /[/\\]app[/\\]models[/\\].+\.rb$/i;

export function isModelFile(filePath: string): boolean {
	return MODEL_FILE.test(filePath);
}
