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
		// Records every component instance that renders and every one that is
		// unmounted, along with the order of unmount and commit calls.
		const spy = async (fn) => {
			const prev = {
				render: options.__r,
				unmount: options.unmount,
				commit: options.__c
			};
			const rendered = [];
			const unmounted = [];
			const events = [];
			options.__r = (vnode) => {
				rendered.push(vnode.__c);
				if (prev.render) prev.render(vnode);
			};
			options.unmount = (vnode) => {
				if (vnode.__c) unmounted.push(vnode.__c);
				events.push('unmount ' + (vnode.type.name || vnode.type));
				if (prev.unmount) prev.unmount(vnode);
			};
			options.__c = (vnode, queue) => {
				events.push('commit');
				if (prev.commit) prev.commit(vnode, queue);
			};
			try {
				await fn(events);
			} finally {
				options.__r = prev.render;
				options.unmount = prev.unmount;
				options.__c = prev.commit;
			}
			return { rendered: [...new Set(rendered)], unmounted, events };
		};

		it('should unmount ancestors after their suspended descendants rendered', async () => {
			const { Suspender, suspended } = createSuspender();
			function Inner() {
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

			const { events } = await spy(async (events) => {
				const promise = renderToStringAsync(<Outer />);
				expect(events).to.deep.equal([]);
				suspended.resolve();
				expect(await promise).to.equal('<!--$s--><p>done</p><!--/$s-->');
			});
			expect(events.indexOf('unmount Inner')).to.be.lessThan(
				events.indexOf('unmount Outer')
			);
			expect(events[events.length - 1]).to.equal('commit');
		});

		it('should unmount every instance once, including ones that suspended', async () => {
			let thrown = false;
			const wait = Promise.resolve();
			function Leaf() {
				if (!thrown) {
					thrown = true;
					throw wait;
				}
				return <p>leaf</p>;
			}
			// A retry of Owner's children renders the same Sibling instance again.
			class Sibling extends Component {
				render() {
					return <b>sibling</b>;
				}
			}
			function Owner() {
				return (
					<Fragment>
						<Sibling />
						<Leaf />
					</Fragment>
				);
			}
			const Shared = () => <i>shared</i>;
			const shared = <Shared />;
			function Root() {
				return (
					<div>
						{shared}
						<Owner />
						{shared}
					</div>
				);
			}

			const { rendered, unmounted } = await spy(async () => {
				expect(await renderToStringAsync(<Root />)).to.contain('<p>leaf</p>');
			});
			// Each rendered instance is unmounted exactly once.
			expect(rendered.length).to.be.greaterThan(4);
			expect(unmounted).to.have.length(rendered.length);
			expect(rendered.every((c) => unmounted.includes(c))).to.equal(true);
		});

		it('should unmount error boundaries after their suspended descendants', async () => {
			const { Suspender, suspended } = createSuspender();
			class Boundary extends Component {
				componentDidCatch() {}
				render() {
					return (
						<Suspense fallback={null}>
							<Suspender>
								<p>done</p>
							</Suspender>
						</Suspense>
					);
				}
			}

			const prevErrorBoundaries = options.errorBoundaries;
			options.errorBoundaries = true;
			try {
				const { events } = await spy(async () => {
					const promise = renderToStringAsync(<Boundary />);
					suspended.resolve();
					await promise;
				});
				expect(events.filter((e) => e === 'unmount Boundary')).to.have.length(
					1
				);
				expect(events.indexOf('unmount Suspender')).to.be.lessThan(
					events.indexOf('unmount Boundary')
				);
			} finally {
				options.errorBoundaries = prevErrorBoundaries;
			}
		});

		it('should reject with an error thrown from options.unmount', async () => {
			const prev = options.unmount;
			options.unmount = () => {
				throw new Error('unmount failed');
			};
			try {
				const App = () => <p>done</p>;
				await expect(renderToStringAsync(<App />)).rejects.toThrow(
					'unmount failed'
				);
			} finally {
				options.unmount = prev;
			}
		});

		it('should call a throwing options.unmount once per instance', async () => {
			const prev = options.unmount;
			let calls = 0;
			options.unmount = (vnode) => {
				if (vnode.type === App) {
					calls++;
					throw new Error('unmount failed');
				}
			};
			function App() {
				return <p>done</p>;
			}
			try {
				await expect(renderToStringAsync(<App />)).rejects.toThrow(
					'unmount failed'
				);
			} finally {
				options.unmount = prev;
			}
			expect(calls).to.equal(1);
		});

		it('should not render retries after the render settled', async () => {
			const slow = createSuspender();
			let fastThrown = false;
			const fast = Promise.resolve();
			function Fast() {
				if (!fastThrown) {
					fastThrown = true;
					throw fast;
				}
				throw new Error('failed');
			}
			function Slow() {
				return <p>slow</p>;
			}
			const Pass = ({ children }) => children;

			let settled = false;
			let late = 0;
			const prev = options.__r;
			options.__r = (vnode) => {
				if (settled) late++;
				if (prev) prev(vnode);
			};
			try {
				await expect(
					renderToStringAsync(
						<div>
							<Pass>
								<slow.Suspender>
									<Slow />
								</slow.Suspender>
							</Pass>
							<Pass>
								<Fast />
							</Pass>
						</div>
					)
				).rejects.toThrow('failed');
				settled = true;
				slow.suspended.resolve();
				await wait(0);
			} finally {
				options.__r = prev;
			}
			expect(late).to.equal(0);
		});
	});

	it('should resolve when the root component suspends', async () => {
		let ready = false;
		const promise = Promise.resolve().then(() => {
			ready = true;
		});
		function App() {
			if (!ready) throw promise;
			return <p>ok</p>;
		}
		expect(await renderToStringAsync(<App />)).to.equal(
			'<!--$s--><p>ok</p><!--/$s-->'
		);
	});

	it('should support suspending with a bare thenable', async () => {
		const thenable = (promise) => ({
			// oxlint-disable-next-line unicorn/no-thenable
			then: (...args) => thenable(promise.then(...args))
		});
		let ready = false;
		const pending = thenable(
			Promise.resolve().then(() => {
				ready = true;
			})
		);
		const Lazy = () => {
			if (!ready) throw pending;
			return <p>ok</p>;
		};
		const Parent = () => <Lazy />;
		expect(
			await renderToStringAsync(
				<div>
					<Parent />
				</div>
			)
		).to.equal('<div><!--$s--><p>ok</p><!--/$s--></div>');
	});

	it('should not leave rejections of abandoned siblings unhandled', async () => {
		const unhandled = [];
		const onUnhandled = (error) => unhandled.push(error);
		process.on('unhandledRejection', onUnhandled);
		try {
			for (const wrap of [
				(children) => <div>{children}</div>,
				(children) => <Suspense fallback="loading">{children}</Suspense>,
				(children) => (
					<div>
						<Suspense fallback="loading">{children[0]}</Suspense>
						{children[1]}
					</div>
				)
			]) {
				let reject;
				const promise = new Promise((_, r) => (reject = r));
				const Lazy = () => {
					throw promise;
				};
				const Parent = () => <Lazy />;
				const Broken = () => {
					throw new Error('broken');
				};
				const error = await renderToStringAsync(
					wrap([<Parent />, <Broken />])
				).catch((e) => e);
				expect(error.message).to.equal('broken');
				reject(new Error('late'));
				await new Promise((r) => setTimeout(r));
			}
			expect(unhandled).to.deep.equal([]);
		} finally {
			process.off('unhandledRejection', onUnhandled);
		}
	});
});
