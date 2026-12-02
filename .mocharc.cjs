/** Unit tests (no VS Code Electron host). */
module.exports = {
	ui: 'tdd',
	timeout: 10_000,
	require: ['./src/test/registerVscodeMock.cjs'],
	spec: ['out/test/unit/**/*.test.js', 'out/test/*.test.js'],
	ignore: ['out/test/integration/**'],
};
