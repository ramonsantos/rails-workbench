'use strict';

const Module = require('node:module');
const path = require('node:path');

const mockPath = path.join(__dirname, 'vscodeMock.cjs');
const originalLoad = Module._load;

Module._load = function (request, parent, isMain) {
	if (request === 'vscode') {
		return originalLoad(mockPath, parent, isMain);
	}
	return originalLoad(request, parent, isMain);
};
