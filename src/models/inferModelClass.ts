import { classifyAssociationName } from '../rails/inflect';

export function inferModelClassFromSymbol(symbol: string): string {
	return classifyAssociationName(symbol);
}
