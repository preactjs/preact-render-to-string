import { renderToString, renderToStringAsync } from '../../src/index.js';
import { version } from 'preact/package.json';
import { h, Fragment, Component, options } from 'preact';
import { Suspense, useId, lazy, createContext } from 'preact/compat';
import { expect, describe, it } from 'vitest';
import { createSuspender } from '../utils.jsx';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

describe('Async renderToString', () => {
	it('should isolate options hooks across suspended renders', async () => {
		const original = {
			beforeDiff: options.__b,
			renderHook: options.__r,
			afterDiff: options.diffed,
			unmountHook: options.unmount,
			commitHook: options.__c,
			skipEffects: options.__s
		};
		const calls = [];
		const record = (label, hook, vnode) => {
			calls.push([label, hook, vnode.type]);
		};
		const install = (label) => {
			options.__b = (vnode) => {
				record(label, 'beforeDiff', vnode);
				if (original.beforeDiff) original.beforeDiff(vnode);
			};
			options.__r = (vnode) => {
				record(label, 'render', vnode);
				if (original.renderHook) original.renderHook(vnode);
			};
			options.diffed = (vnode) => {
				record(label, 'afterDiff', vnode);
				if (original.afterDiff) original.afterDiff(vnode);
			};
			options.unmount = (vnode) => {
				record(label, 'unmount', vnode);
				if (original.unmountHook) original.unmountHook(vnode);
			};
			options.__c = (vnode, commitQueue) => {
				record(label, 'commit', vnode);
				if (original.commitHook) original.commitHook(vnode, commitQueue);
			};
		};

		const { Suspender, suspended } = createSuspender();
		let skipEffectsDuringResume;
		function Child() {
			skipEffectsDuringResume = options.__s;
			return <span>first</span>;
		}
		function Parent() {
			return (
				<Suspense fallback={null}>
					<Suspender>
						<Child />
					</Suspender>
				</Suspense>
			);
		}

		try {
			options.__s = false;
			install('first');
			const pending = renderToStringAsync(<Parent />);

			// Suspended renders must not leak the skip-effects flag globally.
			expect(options.__s).to.equal(false);

			install('second');
			renderToString(<aside>second</aside>);
			expect(options.__s).to.equal(false);

			suspended.resolve();
			expect(await pending).to.equal('<!--$s--><span>first</span><!--/$s-->');

			expect(
				calls.filter(
					([label, hook, type]) =>
						label === 'first' && hook === 'render' && type === Suspender
				)
			).to.have.length(2);
			expect(
				calls.filter(
					([label, hook, type]) =>
						label === 'second' && hook === 'render' && type === Suspender
				)
			).to.have.length(0);
			expect(
				calls.some(
					([label, hook, type]) =>
						label === 'first' && hook === 'commit' && type === Parent
				)
			).to.equal(true);
			expect(
				calls.some(
					([label, hook, type]) =>
						label === 'second' && hook === 'commit' && type === Parent
				)
			).to.equal(false);
			expect(options.__s).to.equal(false);
			expect(skipEffectsDuringResume).to.equal(true);
		} finally {
			options.__b = original.beforeDiff;
			options.__r = original.renderHook;
			options.diffed = original.afterDiff;
			options.unmount = original.unmountHook;
			options.__c = original.commitHook;
			options.__s = original.skipEffects;
		}
	});

	it('should render JSX after a suspense boundary', async () => {
		const { Suspender, suspended } = createSuspender();

		const promise = renderToStringAsync(
			<Suspense fallback={<div>loading...</div>}>
				<Suspender>
					<div class="foo">bar</div>
				</Suspender>
			</Suspense>
		);

		const expected = `<!--$s--><div class="foo">bar</div><!--/$s-->`;

		suspended.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should correctly denote null returns of suspending components', async () => {
		const { Suspender, suspended } = createSuspender();

		const Analytics = () => null;

		const promise = renderToStringAsync(
			<Suspense fallback={<div>loading...</div>}>
				<Suspender>
					<Analytics />
				</Suspender>
				<div class="foo">bar</div>
			</Suspense>
		);

		const expected = `<!--$s--><!--/$s--><div class="foo">bar</div>`;

		suspended.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with nested suspended components', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
						<SuspenderTwo>
							<li>two</li>
						</SuspenderTwo>
						<li>three</li>
					</SuspenderOne>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--$s--><li>two</li><!--/$s--><li>three</li><!--/$s--></ul>`;

		suspendedOne.resolve();
		suspendedTwo.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with nested suspense boundaries', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
						<Suspense fallback={null}>
							<SuspenderTwo>
								<li>two</li>
							</SuspenderTwo>
						</Suspense>
						<li>three</li>
					</SuspenderOne>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--$s--><li>two</li><!--/$s--><li>three</li><!--/$s--></ul>`;

		suspendedOne.resolve();
		suspendedTwo.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with nested suspense boundaries containing multiple suspending components', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();
		const { Suspender: SuspenderThree, suspended: suspendedThree } =
			createSuspender('three');

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
						<Suspense fallback={null}>
							<SuspenderTwo>
								<li>two</li>
							</SuspenderTwo>
							<SuspenderThree>
								<li>three</li>
							</SuspenderThree>
						</Suspense>
						<li>four</li>
					</SuspenderOne>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--$s--><li>two</li><!--/$s--><!--$s--><li>three</li><!--/$s--><li>four</li><!--/$s--></ul>`;

		suspendedOne.resolve();
		suspendedTwo.resolve();
		await wait(0);
		suspendedThree.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with deeply nested suspense boundaries', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();
		const { Suspender: SuspenderThree, suspended: suspendedThree } =
			createSuspender();

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
						<Suspense fallback={null}>
							<SuspenderTwo>
								<li>two</li>
								<Suspense fallback={null}>
									<SuspenderThree>
										<li>three</li>
									</SuspenderThree>
								</Suspense>
							</SuspenderTwo>
						</Suspense>
						<li>four</li>
					</SuspenderOne>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--$s--><li>two</li><!--$s--><li>three</li><!--/$s--><!--/$s--><li>four</li><!--/$s--></ul>`;

		suspendedOne.resolve();
		suspendedTwo.resolve();
		await wait(0);
		suspendedThree.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with multiple suspended direct children within a single suspense boundary', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();
		const { Suspender: SuspenderThree, suspended: suspendedThree } =
			createSuspender();

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
					</SuspenderOne>
					<Suspense fallback={null}>
						<SuspenderTwo>
							<li>two</li>
						</SuspenderTwo>
					</Suspense>
					<SuspenderThree>
						<li>three</li>
					</SuspenderThree>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--/$s--><!--$s--><li>two</li><!--/$s--><!--$s--><li>three</li><!--/$s--></ul>`;

		suspendedOne.resolve();
		suspendedTwo.resolve();
		suspendedThree.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should render JSX with multiple suspended direct children within a single suspense boundary that resolve one-after-another', async () => {
		const { Suspender: SuspenderOne, suspended: suspendedOne } =
			createSuspender();
		const { Suspender: SuspenderTwo, suspended: suspendedTwo } =
			createSuspender();
		const { Suspender: SuspenderThree, suspended: suspendedThree } =
			createSuspender();

		const promise = renderToStringAsync(
			<ul>
				<Suspense fallback={null}>
					<SuspenderOne>
						<li>one</li>
					</SuspenderOne>
					<SuspenderTwo>
						<li>two</li>
					</SuspenderTwo>
					<SuspenderThree>
						<li>three</li>
					</SuspenderThree>
				</Suspense>
			</ul>
		);

		const expected = `<ul><!--$s--><li>one</li><!--/$s--><!--$s--><li>two</li><!--/$s--><!--$s--><li>three</li><!--/$s--></ul>`;

		suspendedOne.promise.then(() => {
			void suspendedTwo.resolve();
		});
		suspendedTwo.promise.then(() => {
			void suspendedThree.resolve();
		});

		suspendedOne.resolve();

		const rendered = await promise;

		expect(rendered).to.equal(expected);
	});

	it('should rethrow error thrown after suspending', async () => {
		const { suspended, getResolved } = createSuspender();

		function Suspender() {
			if (!getResolved()) {
				throw suspended.promise;
			}

			throw new Error('fail');
		}

		const promise = renderToStringAsync(
			<Suspense fallback={<div>loading...</div>}>
				<Suspender />
			</Suspense>
		);

		let msg = '';
		try {
			suspended.resolve();
			await promise;
		} catch (err) {
			msg = err.message;
		}

		expect(msg).to.equal('fail');
	});

	it('should support hooks', async () => {
		const { suspended, getResolved } = createSuspender();

		function Suspender() {
			const id = useId();

			if (!getResolved()) {
				throw suspended.promise;
			}

			return <p>{typeof id === 'string' ? 'ok' : 'fail'}</p>;
		}

		const promise = renderToStringAsync(
			<Suspense fallback={<div>loading...</div>}>
				<Suspender />
			</Suspense>
		);

		suspended.resolve();
		const rendered = await promise;
		expect(rendered).to.equal('<!--$s--><p>ok</p><!--/$s-->');
	});

	const Id = () => <input id={useId()} />;
	// Preact 10 doesn't scope useId per Suspense boundary
	it.skipIf(version.startsWith('10.'))(
		'should restart the ids of a boundary that retries',
		async () => {
			const { suspended, Suspender } = createSuspender();
			const promise = renderToStringAsync(
				<Suspense fallback={null}>
					<Id />
					<Suspender>
						<Id />
					</Suspender>
				</Suspense>
			);
			suspended.resolve();
			const rendered = await promise;

			expect(rendered.replace(/<!--\/?\$s-->/g, '')).to.equal(
				renderToString(
					<Suspense fallback={null}>
						<Id />
						<Id />
					</Suspense>
				)
			);
		}
	);

	it('should work with an in-render suspension', async () => {
		const Context = createContext();

		let c = 0;

		const Fetcher = ({ children }) => {
			c++;
			if (c === 1) {
				throw Promise.resolve();
			}
			return <Fragment>{children}</Fragment>;
		};

		const LazyComponent = lazy(
			async () =>
				function ImportedComponent() {
					return <div>2</div>;
				}
		);

		const LoadableComponent = () => (
			<Suspense fallback={'...loading'}>
				<LazyComponent />
			</Suspense>
		);

		const rendered = await renderToStringAsync(
			<Context.Provider>
				<Fetcher>
					<LoadableComponent />
				</Fetcher>
			</Context.Provider>
		);

		// Before we get to the actual DOM this suspends twice
		expect(rendered).to.equal(
			`<!--$s--><!--$s--><div>2</div><!--/$s--><!--/$s-->`
		);
	});

	it('should not produce commas or [object Promise] when cascading suspensions produce array results', async () => {
		// Regression: when component A suspends then re-renders with children
		// that also suspend at multiple levels (B→C→D), the .then() handler
		// wrapping suspended output receives an Array instead of a string.
		// String concatenation with an Array calls Array.toString(), injecting
		// commas into the HTML.
		let aResolved = false;
		const aPromise = new Promise((r) =>
			setTimeout(() => {
				aResolved = true;
				r();
			}, 5)
		);

		let cResolved = false;
		const cPromise = new Promise((r) =>
			setTimeout(() => {
				cResolved = true;
				r();
			}, 15)
		);

		let dResolved = false;
		const dPromise = new Promise((r) =>
			setTimeout(() => {
				dResolved = true;
				r();
			}, 25)
		);

		function A() {
			if (!aResolved) throw aPromise;
			return <B />;
		}

		function B() {
			return (
				<div>
					<p>b-content</p>
					<C />
					<p>b-footer</p>
				</div>
			);
		}

		function C() {
			if (!cResolved) throw cPromise;
			return (
				<Fragment>
					<span>c-before</span>
					<D />
					<span>c-after</span>
				</Fragment>
			);
		}

		function D() {
			if (!dResolved) throw dPromise;
			return <em>d-content</em>;
		}

		const rendered = await renderToStringAsync(
			<Suspense fallback={null}>
				<A />
			</Suspense>
		);

		expect(rendered).not.to.contain(',');
		expect(rendered).not.to.contain('[object Promise]');
		expect(rendered).to.contain('<p>b-content</p>');
		expect(rendered).to.contain('<span>c-before</span>');
		expect(rendered).to.contain('<em>d-content</em>');
		expect(rendered).to.contain('<span>c-after</span>');
		expect(rendered).to.contain('<p>b-footer</p>');
	});

	describe('precompiled templates', () => {
		it('should resolve suspended children inside a template', async () => {
			const { Suspender, suspended } = createSuspender();
			const Outer = ({ children }) => (
				<Fragment tpl={['<div class="wrap">', '</div>']} exprs={[children]} />
			);

			const pending = renderToStringAsync(
				<Outer>
					<i>a</i>
					<Suspense fallback="loading">
						<Suspender>
							<b>lazy</b>
						</Suspender>
					</Suspense>
				</Outer>
			);
			suspended.resolve();

			expect(await pending).to.equal(
				'<div class="wrap"><i>a</i><!--$s--><b>lazy</b><!--/$s--></div>'
			);
		});

		it('should keep template parts in order around multiple suspended expressions', async () => {
			const first = createSuspender();
			const second = createSuspender();

			const pending = renderToStringAsync(
				<Fragment
					tpl={['<ul><li>', '</li><li>', '</li></ul>']}
					exprs={[
						<Suspense fallback="x">
							<first.Suspender>
								<b>one</b>
							</first.Suspender>
						</Suspense>,
						<Suspense fallback="y">
							<second.Suspender>
								<b>two</b>
							</second.Suspender>
						</Suspense>
					]}
				/>
			);
			second.suspended.resolve();
			first.suspended.resolve();

			expect(await pending).to.equal(
				'<ul><li><!--$s--><b>one</b><!--/$s--></li><li><!--$s--><b>two</b><!--/$s--></li></ul>'
			);
		});
	});

	describe('dangerouslySetInnerHTML', () => {
		it('should support dangerouslySetInnerHTML', async () => {
			// some invalid HTML to make sure we're being flakey:
			let html = '<a href="foo">asdf</a> some text <ul><li>foo<li>bar</ul>';
			let rendered = await renderToStringAsync(
				<div id="f" dangerouslySetInnerHTML={{ __html: html }} />
			);
			expect(rendered).to.equal(`<div id="f">${html}</div>`);
		});

		it('should accept undefined dangerouslySetInnerHTML', async () => {
			const Test = () => (
				<Fragment>
					<div>hi</div>
					<div dangerouslySetInnerHTML={undefined} />
				</Fragment>
			);

			const rendered = await renderToStringAsync(<Test />);
			expect(rendered).to.equal('<div>hi</div><div></div>');
		});

		it('should accept null __html', async () => {
			const Test = () => (
				<Fragment>
					<div>hi</div>
					<div dangerouslySetInnerHTML={{ __html: null }} />
				</Fragment>
			);
			const rendered = await renderToStringAsync(<Test />);
			expect(rendered).to.equal('<div>hi</div><div></div>');
		});

		it('should override children', async () => {
			let rendered = await renderToStringAsync(
				<div dangerouslySetInnerHTML={{ __html: 'foo' }}>
					<b>bar</b>
				</div>
			);
			expect(rendered).to.equal('<div>foo</div>');
		});
	});

	describe('options.unmount', () => {
		const withUnmountSpy = async (type, fn) => {
			const events = [];
			const prev = options.unmount;
			options.unmount = (vnode) => {
				if (vnode.type === type) events.push('unmount');
				if (prev) prev(vnode);
			};
			try {
				await fn(events);
			} finally {
				options.unmount = prev;
			}
			return events;
		};

		it('should wait for suspended descendants before unmounting an ancestor', async () => {
			const { Suspender, suspended } = createSuspender();
			let events;
			function Inner() {
				events.push('render');
				return <p>done</p>;
			}
			function Outer() {
				return (
					<Suspense fallback={null}>
						<Suspender>
							<Inner />
						</Suspender>
					</Suspense>
				);
			}

			await withUnmountSpy(Outer, async (e) => {
				events = e;
				const promise = renderToStringAsync(<Outer />);
				expect(events).to.deep.equal([]);
				suspended.resolve();
				expect(await promise).to.equal('<!--$s--><p>done</p><!--/$s-->');
				await wait(0);
			});
			expect(events).to.deep.equal(['render', 'unmount']);
		});

		it('should wait for suspended descendants of an error boundary', async () => {
			const { Suspender, suspended } = createSuspender();
			let events;
			function Inner() {
				events.push('render');
				return <p>done</p>;
			}
			class Boundary extends Component {
				componentDidCatch() {}
				render() {
					return (
						<Suspense fallback={null}>
							<Suspender>
								<Inner />
							</Suspender>
						</Suspense>
					);
				}
			}

			const prevErrorBoundaries = options.errorBoundaries;
			options.errorBoundaries = true;
			try {
				await withUnmountSpy(Boundary, async (e) => {
					events = e;
					const promise = renderToStringAsync(<Boundary />);
					expect(events).to.deep.equal([]);
					suspended.resolve();
					expect(await promise).to.equal('<!--$s--><p>done</p><!--/$s-->');
					await wait(0);
				});
			} finally {
				options.errorBoundaries = prevErrorBoundaries;
			}
			expect(events).to.deep.equal(['render', 'unmount']);
		});

		it('should unmount synchronously when nothing suspended', async () => {
			function Outer() {
				return <p>done</p>;
			}
			const events = await withUnmountSpy(Outer, async () => {
				await renderToStringAsync(<Outer />);
			});
			expect(events).to.deep.equal(['unmount']);
		});
	});
});
