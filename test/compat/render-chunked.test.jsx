import { h, options, createContext } from 'preact';
import { version } from 'preact/package.json';
import { expect, describe, it } from 'vitest';
import { Suspense } from 'preact/compat';
import { useId, useContext } from 'preact/hooks';
import { renderToChunks } from '../../src/lib/chunked';
import { renderToString } from '../../src/index';
import {
	createSubtree,
	createInitScript,
	createClientRenderInstruction
} from '../../src/lib/client';
import { Deferred } from '../../src/lib/util';
import { createSuspender } from '../utils';
import { VNODE, PARENT } from '../../src/lib/constants';

// Preact 10 shares one useId counter across the tree ("P0-1"), Preact 11
// gives each Suspense boundary its own ("P0-1-0"). Gate on the version rather
// than the output, so a v11 that stops scoping fails instead of skipping.
const isV10 = version.startsWith('10.');
const Id = () => <input id={useId()} />;
const ids = (html) => Array.from(html.matchAll(/id="([^"]+)"/g), (m) => m[1]);

describe('renderToChunks', () => {
	it('should render non-suspended JSX in one go', async () => {
		const result = [];
		await renderToChunks(<div class="foo">bar</div>, {
			onWrite: (s) => result.push(s)
		});

		expect(result).toEqual(['<div class="foo">bar</div>']);
	});

	it('should render fallback + attach loaded subtree on suspend', async () => {
		const { Suspender, suspended } = createSuspender();

		const result = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();

		await promise;

		expect(result).to.deep.equal([
			'<div><!--$s:5-->loading...<!--/$s:5--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('5', '<p>it works</p>'),
			'</div>'
		]);
	});

	it('should abort pending suspensions with AbortSignal', async () => {
		const { Suspender, suspended } = createSuspender();

		const controller = new AbortController();
		const result = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{
				onWrite: (s) => result.push(s),
				onError: () => {},
				abortSignal: controller.signal
			}
		);

		controller.abort();
		await promise;

		suspended.resolve();

		expect(result).to.deep.equal([
			'<div><!--$s:10-->loading...<!--/$s:10--></div>',
			'<div hidden>',
			createInitScript(),
			createClientRenderInstruction('10'),
			'</div>'
		]);
	});

	it('should encounter no circular references when rendering a suspense boundary subtree', async () => {
		const { Suspender, suspended } = createSuspender();

		const visited = new Set();
		let circular = false;

		function CircularReferenceCheck() {
			let root = this[VNODE];
			while (root !== null && root[PARENT] !== null) {
				if (visited.has(root)) {
					// Can't throw an error here, _catchError handler will also loop infinitely
					circular = true;
					break;
				}
				visited.add(root);
				root = root[PARENT];
			}
			return <p>it works</p>;
		}

		const result = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Suspender>
						<CircularReferenceCheck />
					</Suspender>
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s) }
		);

		suspended.resolve();
		await promise;

		if (circular) {
			throw new Error('CircularReference');
		}

		expect(result).to.deep.equal([
			'<div><!--$s:16-->loading...<!--/$s:16--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('16', '<p>it works</p>'),
			'</div>'
		]);
	});

	it('should support using useId hooks inside a suspense boundary', async () => {
		const { Suspender, suspended } = createSuspender();

		function ComponentWithId() {
			const id = useId();
			return <p>id: {id}</p>;
		}

		const result = [];
		const promise = renderToChunks(
			<div>
				<ComponentWithId />
				<Suspense fallback="loading...">
					<Suspender>
						<ComponentWithId />
					</Suspender>
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s) }
		);

		suspended.resolve();
		await promise;

		const expected = (id) => [
			'<div><p>id: P0-0</p><!--$s:24-->loading...<!--/$s:24--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('24', `<p>id: ${id}</p>`),
			'</div>'
		];
		expect(result).to.deep.equal(expected(isV10 ? 'P0-1' : 'P0-1-0'));
	});

	it('should support using multiple useId hooks inside multiple suspense boundaries', async () => {
		const { Suspender, suspended } = createSuspender();
		const { Suspender: Suspender2, suspended: suspended2 } = createSuspender();

		function ComponentWithId() {
			const id = useId();
			return <p>id: {id}</p>;
		}

		const result = [];
		const promise = renderToChunks(
			<div>
				<ComponentWithId />
				<Suspense fallback="loading...">
					<Suspender>
						<ComponentWithId />
					</Suspender>
				</Suspense>
				<Suspense fallback="loading...">
					<Suspender2>
						<ComponentWithId />
					</Suspender2>
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s) }
		);

		suspended.resolve();
		suspended2.resolve();
		await promise;

		const expected = (id1, id2) => [
			'<div><p>id: P0-0</p><!--$s:33-->loading...<!--/$s:33--><!--$s:36-->loading...<!--/$s:36--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('33', `<p>id: ${id1}</p>`),
			createSubtree('36', `<p>id: ${id2}</p>`),
			'</div>'
		];
		expect(result).to.deep.equal(
			isV10 ? expected('P0-1', 'P0-2') : expected('P0-1-0', 'P0-2-0')
		);
	});

	it('should inject deferred content before </body></html> for full document rendering', async () => {
		const { Suspender, suspended } = createSuspender();

		const result = [];
		const promise = renderToChunks(
			<html>
				<head>
					<title>Test</title>
				</head>
				<body>
					<Suspense fallback="loading...">
						<Suspender />
					</Suspense>
				</body>
			</html>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		const fullHtml = result.join('');

		// Deferred wrapper must appear before </body></html>, not after
		const deferredPos = fullHtml.indexOf('<div hidden>');
		const bodyClosePos = fullHtml.indexOf('</body>');
		const htmlClosePos = fullHtml.indexOf('</html>');

		expect(deferredPos).toBeGreaterThan(-1);
		expect(deferredPos).toBeLessThan(bodyClosePos);
		expect(bodyClosePos).toBeLessThan(htmlClosePos);

		// The document must end with </html>
		expect(fullHtml.endsWith('</html>')).toBe(true);
		// No content after </html>
		expect(result[result.length - 1]).toBe('</body></html>');
	});

	it('should prepend <!DOCTYPE html> when rendering a full document with suspended content', async () => {
		const { Suspender, suspended } = createSuspender();

		const result = [];
		const promise = renderToChunks(
			<html>
				<head>
					<title>Test</title>
				</head>
				<body>
					<Suspense fallback="loading...">
						<Suspender />
					</Suspense>
				</body>
			</html>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		// The first chunk must be prefixed with <!DOCTYPE html>
		expect(result[0].startsWith('<!DOCTYPE html>')).toBe(true);

		// The full output must start with the doctype
		const fullHtml = result.join('');
		expect(fullHtml.startsWith('<!DOCTYPE html>')).toBe(true);

		// The doctype should appear exactly once
		const doctypeCount = (fullHtml.match(/<!DOCTYPE html>/gi) || []).length;
		expect(doctypeCount).toBe(1);
	});

	it('should not prepend <!DOCTYPE html> when rendering a non-document fragment with suspended content', async () => {
		const { Suspender, suspended } = createSuspender();

		const result = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		const fullHtml = result.join('');
		expect(fullHtml.includes('<!DOCTYPE html>')).toBe(false);
	});

	it('should support a component that suspends multiple times', async () => {
		const { Suspender, suspended } = createSuspender();
		const { Suspender: Suspender2, suspended: suspended2 } = createSuspender();

		function MultiSuspender() {
			return (
				<Suspense fallback="loading part 1...">
					<Suspender />
					<Suspender2 />
				</Suspense>
			);
		}

		const result = [];
		const promise = renderToChunks(
			<div>
				<MultiSuspender />
			</div>,
			{ onWrite: (s) => result.push(s) }
		);

		suspended.resolve();
		suspended2.resolve();
		await promise;

		expect(result).to.deep.equal([
			'<div><!--$s:70-->loading part 1...<!--/$s:70--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('70', '<p>it works</p><p>it works</p>'),
			'</div>'
		]);
	});

	it('should include the nonce attribute on the init script when a nonce is provided', async () => {
		const { Suspender, suspended } = createSuspender();

		const result = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s), nonce: 'r4nd0m-nonce' }
		);
		suspended.resolve();
		await promise;

		const fullHtml = result.join('');
		expect(fullHtml).to.contain('<script nonce="r4nd0m-nonce">');

		// The init script should be the only script emitted
		expect(result[2]).to.equal(createInitScript('r4nd0m-nonce'));
	});

	it.each([
		['null', null],
		['false', false],
		['an empty string', ''],
		['an empty array', []]
	])(
		'should replace the fallback when suspended content resolves to %s',
		async (_, children) => {
			const { Suspender, suspended } = createSuspender();
			const result = [];
			const promise = renderToChunks(
				<Suspense fallback="loading...">
					<Suspender>{children}</Suspender>
				</Suspense>,
				{ onWrite: (chunk) => result.push(chunk) }
			);

			suspended.resolve();
			await promise;

			const id = result[0].match(/\$s:(\d+)/)[1];
			expect(result).toEqual([
				`<!--$s:${id}-->loading...<!--/$s:${id}-->`,
				'<div hidden>',
				createInitScript(),
				createSubtree(id, ''),
				'</div>'
			]);
		}
	);

	it('should wait for every suspension in a boundary before patching it', async () => {
		const first = createSuspender();
		const second = createSuspender();
		const result = [];
		const promise = renderToChunks(
			<Suspense fallback="loading...">
				<first.Suspender>
					<p>first</p>
				</first.Suspender>
				<second.Suspender>
					<p>second</p>
				</second.Suspender>
			</Suspense>,
			{ onWrite: (chunk) => result.push(chunk) }
		);

		first.suspended.resolve();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(
			result.filter((chunk) => chunk.startsWith('<preact-island'))
		).toEqual([]);

		second.suspended.resolve();
		await promise;
		const patches = result.filter((chunk) =>
			chunk.startsWith('<preact-island')
		);
		expect(patches).toHaveLength(1);
		expect(patches[0]).toContain('<p>first</p><p>second</p>');
	});

	it('should keep the siblings of a wrapped suspender inside the boundary', async () => {
		const { Suspender, suspended } = createSuspender();
		const Card = ({ children }) => <div class="card">{children}</div>;
		const result = [];
		const promise = renderToChunks(
			<main>
				<Suspense fallback={<i>loading</i>}>
					<h1>header</h1>
					<Card>
						<Suspender />
					</Card>
					<footer>footer</footer>
				</Suspense>
			</main>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		const id = result[0].match(/\$s:(-?\d+)/)[1];
		expect(result).to.deep.equal([
			`<main><!--$s:${id}--><i>loading</i><!--/$s:${id}--></main>`,
			'<div hidden>',
			createInitScript(),
			createSubtree(
				id,
				'<h1>header</h1><div class="card"><p>it works</p></div><footer>footer</footer>'
			),
			'</div>'
		]);
	});

	it('should stream a boundary found in discarded content once, inside its parent', async () => {
		const outer = createSuspender();
		const inner = createSuspender();
		const Card = ({ children }) => <div>{children}</div>;
		const result = [];
		const promise = renderToChunks(
			<Suspense fallback="outer">
				<Card>
					<outer.Suspender />
				</Card>
				<Suspense fallback="inner">
					<Card>
						<inner.Suspender>inner</inner.Suspender>
					</Card>
				</Suspense>
			</Suspense>,
			{ onWrite: (s) => result.push(s) }
		);
		outer.suspended.resolve();
		await new Promise((r) => setTimeout(r));
		inner.suspended.resolve();
		await promise;

		const html = result.join('');
		const [outerId, innerId] = [...html.matchAll(/<!--\$s:(-?\d+)/g)].map(
			(m) => m[1]
		);
		expect(result[0]).to.equal(
			`<!--$s:${outerId}-->outer<!--/$s:${outerId}-->`
		);
		expect(result.slice(3)).to.deep.equal([
			createSubtree(
				outerId,
				`<div><p>it works</p></div><!--$s:${innerId}-->inner<!--/$s:${innerId}-->`
			),
			createSubtree(innerId, '<div>inner</div>'),
			'</div>'
		]);
	});

	it('should not treat a component that catches suspensions on its instance as a boundary', async () => {
		const { Suspender, suspended } = createSuspender();
		const Route = ({ route }) => route;
		function Router({ children }) {
			this.__c = () => {};
			return <Route route={children[1]} />;
		}
		const result = [];
		const promise = renderToChunks(
			<Suspense fallback="loading">
				<Router>
					<p>a</p>
					<Suspender>b</Suspender>
					<p>c</p>
				</Router>
			</Suspense>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		const id = result[0].match(/\$s:(-?\d+)/)[1];
		expect(result[3]).to.equal(createSubtree(id, 'b'));
	});

	it('should retry a boundary with its own context', async () => {
		const { Suspender, suspended } = createSuspender();
		const Depth = createContext(0);
		function Nested({ children }) {
			const depth = useContext(Depth) + 1;
			return (
				<Depth.Provider value={depth}>
					<p>depth {depth}</p>
					{children}
				</Depth.Provider>
			);
		}
		const result = [];
		const promise = renderToChunks(
			<Suspense fallback="loading">
				<Nested>
					<Nested>
						<Suspender />
					</Nested>
				</Nested>
			</Suspense>,
			{ onWrite: (s) => result.push(s) }
		);
		suspended.resolve();
		await promise;

		const id = result[0].match(/\$s:(-?\d+)/)[1];
		expect(result[3]).to.equal(
			createSubtree(id, '<p>depth 1</p><p>depth 2</p><p>it works</p>')
		);
	});

	it('should report a boundary that throws after resuming and leave it to the client', async () => {
		const { suspended, getResolved } = createSuspender();
		const error = new Error('render failed');
		function Thrower() {
			if (!getResolved()) throw suspended.promise;
			throw error;
		}

		const result = [];
		const errors = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="loading...">
					<Thrower />
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s), onError: (e) => errors.push(e) }
		);
		suspended.resolve();
		await promise;

		expect(errors).to.deep.equal([error]);
		const id = /\$s:(\d+)/.exec(result[0])[1];
		expect(result.slice(3)).to.deep.equal([
			createClientRenderInstruction(id),
			'</div>'
		]);
	});

	it('should report a rejected suspension and keep streaming its siblings', async () => {
		const failed = new Deferred();
		function Failing() {
			throw failed.promise;
		}
		const working = createSuspender();
		const error = new Error('fetch failed');

		const result = [];
		const errors = [];
		const promise = renderToChunks(
			<div>
				<Suspense fallback="a...">
					<Failing />
				</Suspense>
				<Suspense fallback="b...">
					<working.Suspender />
				</Suspense>
			</div>,
			{ onWrite: (s) => result.push(s), onError: (e) => errors.push(e) }
		);
		failed.reject(error);
		await Promise.resolve();
		working.suspended.resolve();
		await promise;

		const html = result.join('');
		expect(errors).to.deep.equal([error]);
		expect(html).to.contain('a...');
		expect(html).to.match(/<script>.*\$s!:/);
		expect(html).to.match(/<preact-island[^>]*><p>it works<\/p>/);
		expect(html).not.to.contain('undefined');
	});

	it('should prepend <!DOCTYPE html> when rendering a full document that does not suspend', async () => {
		const result = [];
		await renderToChunks(
			<html>
				<body>
					<p>ready</p>
				</body>
			</html>,
			{ onWrite: (s) => result.push(s) }
		);

		expect(result).to.deep.equal([
			'<!DOCTYPE html><html><body><p>ready</p></body></html>'
		]);
	});

	it('should unmount every instance once the stream is done', async () => {
		const outer = createSuspender();
		const nested = createSuspender();
		let thrown = false;
		const wait = Promise.resolve();
		function Wait() {
			if (!thrown) {
				thrown = true;
				throw wait;
			}
			return <p>waited</p>;
		}
		function Owner() {
			return <Wait />;
		}
		function Outer() {
			return (
				<div>
					<Suspense fallback="loading...">
						<Owner />
					</Suspense>
					<Suspense fallback="loading...">
						<outer.Suspender>
							<Suspense fallback="loading nested...">
								<nested.Suspender>
									<p>nested</p>
								</nested.Suspender>
							</Suspense>
						</outer.Suspender>
					</Suspense>
				</div>
			);
		}

		const prev = { render: options.__r, unmount: options.unmount };
		const rendered = new Set();
		const unmounted = [];
		let outerUnmounted = false;
		options.__r = (vnode) => {
			rendered.add(vnode.__c);
			if (prev.render) prev.render(vnode);
		};
		options.unmount = (vnode) => {
			if (vnode.__c) unmounted.push(vnode.__c);
			if (vnode.type === Outer) outerUnmounted = true;
			if (prev.unmount) prev.unmount(vnode);
		};
		try {
			const promise = renderToChunks(<Outer />, { onWrite: () => {} });
			outer.suspended.resolve();
			await outer.suspended.promise;
			await new Promise((r) => setTimeout(r, 0));
			// The retry revealed a nested boundary that is still pending.
			expect(outerUnmounted).to.equal(false);
			nested.suspended.resolve();
			await promise;
		} finally {
			options.__r = prev.render;
			options.unmount = prev.unmount;
		}
		expect(outerUnmounted).to.equal(true);
		// Each rendered instance is unmounted exactly once.
		expect(unmounted).to.have.length(rendered.size);
		expect([...rendered].every((c) => unmounted.includes(c))).to.equal(true);
	});
});

describe('createInitScript', () => {
	it('should not include a nonce attribute by default', () => {
		const script = createInitScript();
		expect(script.startsWith('<script>')).to.be.true;
		expect(script).to.not.contain('nonce=');
	});

	it('should include a nonce attribute when a nonce is provided', () => {
		const script = createInitScript('r4nd0m-nonce');
		expect(script.startsWith('<script nonce="r4nd0m-nonce">')).to.be.true;
	});

	it('should encode HTML entities in the nonce', () => {
		const script = createInitScript('a"b&c<d');
		expect(script.startsWith('<script nonce="a&quot;b&amp;c&lt;d">')).to.be
			.true;
	});
});

describe('scoped useId', () => {
	it('preserves ids when a partially rendered Suspense boundary retries', async ({
		skip
	}) => {
		const expected = ids(
			renderToString(
				<Suspense fallback={null}>
					<Id />
					<Id />
				</Suspense>
			)
		);
		if (isV10) skip();
		const { Suspender, suspended } = createSuspender();
		const chunks = [];
		const done = renderToChunks(
			<Suspense fallback="loading">
				<Id />
				<Suspender>
					<Id />
				</Suspender>
			</Suspense>,
			{ onWrite: (chunk) => chunks.push(chunk) }
		);
		expect(chunks.join('')).to.contain('loading');
		suspended.resolve();
		await done;
		expect(ids(chunks.join(''))).to.deep.equal(expected);
	});

	it("keeps a fallback's ids from moving the ids after its boundary", async ({
		skip
	}) => {
		const Pass = ({ children }) => children;
		const tree = (Wrapper) => (
			<div>
				<Suspense fallback={<Id />}>
					<Wrapper>
						<Id />
					</Wrapper>
				</Suspense>
				<Id />
			</div>
		);
		const [inside, after] = ids(renderToString(tree(Pass)));
		if (isV10) skip();
		const { Suspender, suspended } = createSuspender();
		const chunks = [];
		const done = renderToChunks(tree(Suspender), {
			onWrite: (chunk) => chunks.push(chunk)
		});
		// The fallback takes the boundary's first id, like the client's would.
		expect(ids(chunks[0])).to.deep.equal([inside, after]);
		suspended.resolve();
		await done;
		expect(ids(chunks.slice(1).join(''))).to.deep.equal([inside]);
	});
});
