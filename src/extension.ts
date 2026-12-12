import * as vscode from 'vscode';
import { registerActivityBar } from './activityBar/homeView';
import { registerMethodVisibility } from './methodVisibility/registerMethodVisibility';
import { registerModelsFeature } from './models/registerModels';
import { registerPartials } from './partials/definitionProvider';
import { registerRailsRootCache } from './rails/railsRoot';
import { registerRoutesFeature } from './routes/registerRoutes';
import { registerSchemaFeature } from './schema/registerSchema';

export function activate(context: vscode.ExtensionContext): void {
	registerRailsRootCache(context);
	registerActivityBar(context);
	registerPartials(context);
	registerRoutesFeature(context);
	registerSchemaFeature(context);
	registerModelsFeature(context);
	registerMethodVisibility(context);
}

export function deactivate(): void {}
