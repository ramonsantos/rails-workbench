import * as assert from 'node:assert';
import { parseRoutesOutput } from '../routes/parseRoutesOutput';

const FIXTURE = `
                                  Prefix Verb   URI Pattern                       Controller#Action
        products GET    /products(.:format)          products#index
                 POST   /products(.:format)          products#create
         product GET    /products/:id(.:format)      products#show
    admin_products GET    /admin/products(.:format)    admin/products#index
`;

suite('parseRoutesOutput', () => {
	test('parses named helpers and continuation rows', () => {
		const index = parseRoutesOutput(FIXTURE);
		const products = index.get('products');
		assert.ok(products);
		assert.ok(products!.actions.has('index'));
		assert.ok(products!.actions.has('create'));
		assert.deepStrictEqual(products!.params, []);

		const product = index.get('product');
		assert.ok(product);
		assert.ok(product!.actions.has('show'));
		assert.deepStrictEqual(product!.params, ['id']);
	});

	test('parses namespaced controllers', () => {
		const index = parseRoutesOutput(FIXTURE);
		const admin = index.get('admin_products');
		assert.ok(admin);
		assert.strictEqual(admin!.controller, 'admin/products');
		assert.ok(admin!.actions.has('index'));
	});

	test('parses Rails 8 Routes for application banner', () => {
		const output = `Routes for application:
                                      Prefix Verb   URI Pattern                       Controller#Action
                             admin_articles GET    /admin/articles(.:format)        admin/articles#index
                          new_admin_article GET    /admin/articles/new(.:format)    admin/articles#new`;
		const index = parseRoutesOutput(output);
		assert.ok(index.get('admin_articles'));
		assert.ok(index.get('new_admin_article'));
	});

	test('ignores engine route blocks', () => {
		const output = `
Routes for Rswag::Ui::Engine:
  rswag_ui GET /api-docs rswag/ui/home#index

        products GET /products(.:format) products#index
`;
		const index = parseRoutesOutput(output);
		assert.strictEqual(index.has('rswag_ui'), false);
		assert.ok(index.get('products'));
	});

	test('supports combined HTTP verbs', () => {
		const output = `login GET|POST /login(.:format) sessions#new`;
		const index = parseRoutesOutput(output);
		const login = index.get('login');
		assert.ok(login);
		assert.ok(login!.methods.has('GET'));
		assert.ok(login!.methods.has('POST'));
	});

	test('merges verbs for same action on continuation rows', () => {
		const output = `products GET /products(.:format) products#index
                 HEAD /products(.:format) products#index`;
		const index = parseRoutesOutput(output);
		const route = index.get('products');
		assert.ok(route);
		assert.ok(route!.methods.has('HEAD'));
	});

	test('ignores continuation without helper prefix', () => {
		const output = `POST /products(.:format) products#create`;
		assert.strictEqual(parseRoutesOutput(output).size, 0);
	});

	test('skips standalone engine header lines', () => {
		const output = `Routes for MissionControl::Jobs::Engine:
        home GET / home#index`;
		const index = parseRoutesOutput(output);
		assert.strictEqual(index.has('home'), false);
	});

	test('drops continuation rows when helper record missing', () => {
		const output = `unknown_helper GET /x x#y
                 POST /x x#z`;
		assert.deepStrictEqual(
			[...parseRoutesOutput(output).keys()],
			['unknown_helper'],
		);
	});

	test('skips empty lines and engine header rows', () => {
		const output = `
Routes for Custom::Engine:

   
products GET /products products#index`;
		assert.ok(parseRoutesOutput(output).get('products'));
	});

	test('ignores non-route lines in output', () => {
		const output = `not a route line
products GET /products products#index`;
		const index = parseRoutesOutput(output);
		assert.ok(index.get('products'));
	});

	test('engine block ends on blank line', () => {
		const output = `Routes for Foo::Engine:
  dummy GET /d d#i

        root GET / root#index`;
		const index = parseRoutesOutput(output);
		assert.ok(index.get('root'));
	});
});
