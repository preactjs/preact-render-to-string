/*global globalThis*/
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { h, options, Component } from 'preact';
import { Suspense } from 'preact/compat';
import { useErrorBoundary, useId, useState } from 'preact/hooks';
import renderToString, { renderToStringAsync } from '../src/index.js';
import { renderToReadableStream } from '../src/stream.js';
import { createSuspender } from './utils';

describe('useErrorBoundary', () => {
	beforeEach(() => {
		options.errorBoundaries = true;
	});
	afterEach(() => {
		options.errorBoundaries = false;
	});

	function Thrower() {
		throw new Error('boom');
	}

	it('renders the fallback of a hook boundary', () => {
		let cbErr;
		function Boundary({ children }) {
			const [error] = useErrorBoundary((e) => (cbErr = e));
			return error ? <p>caught {error.message}</p> : children;
		}
		expect(
			renderToString(
				<div>
					<Boundary>
						<span>
							<Thrower />
						</span>
					</Boundary>
				</div>
			)
		).to.equal('<div><p>caught boom</p></div>');
		expect(cbErr.message).to.equal('boom');
	});

	it('keeps other hook state across the retry', () => {
		function Boundary({ children }) {
			const [label] = useState('x');
			const [error] = useErrorBoundary();
			return error ? <p>{label}</p> : children;
		}
		expect(
			renderToString(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.equal('<p>x</p>');
	});

	it('settles state updates made while rendering the fallback', () => {
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			const [count, setCount] = useState(0);
			if (error && count === 0) setCount(1);
			return error ? <b>{count}</b> : children;
		}
		expect(
			renderToString(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.equal('<b>1</b>');
	});

	it('renders children normally when nothing throws', () => {
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(
			renderToString(
				<Boundary>
					<b>ok</b>
				</Boundary>
			)
		).to.equal('<b>ok</b>');
	});

	it('nests hook and class boundaries', () => {
		function HookB({ children }) {
			const [error] = useErrorBoundary();
			return error ? <i>hook</i> : children;
		}
		class ClassB extends Component {
			static getDerivedStateFromError() {
				return { e: true };
			}
			render() {
				return this.state.e ? <i>class</i> : this.props.children;
			}
		}
		expect(
			renderToString(
				<ClassB>
					<HookB>
						<Thrower />
					</HookB>
				</ClassB>
			)
		).to.equal('<i>hook</i>');
	});

	it('lets an outer boundary catch an error thrown by a boundary itself', () => {
		function Boundary() {
			useErrorBoundary();
			throw new Error('inner');
		}
		function Outer({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>{error.message}</p> : children;
		}
		expect(
			renderToString(
				<Outer>
					<Boundary />
				</Outer>
			)
		).to.equal('<p>inner</p>');
	});

	it('passes an error thrown by the fallback to an outer boundary', () => {
		function FallbackThrower() {
			throw new Error('fallback');
		}
		function Inner({ children }) {
			const [error] = useErrorBoundary();
			return error ? <FallbackThrower /> : children;
		}
		function Outer({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>{error.message}</p> : children;
		}
		expect(
			renderToString(
				<Outer>
					<Inner>
						<Thrower />
					</Inner>
				</Outer>
			)
		).to.equal('<p>fallback</p>');
	});

	it('does nothing without options.errorBoundaries', () => {
		options.errorBoundaries = false;
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(() =>
			renderToString(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.throw('boom');
	});

	it('works with renderToStringAsync', async () => {
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(
			await renderToStringAsync(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.equal('<p>caught</p>');
	});
});

describe('error boundaries and suspension', () => {
	beforeAll(async () => {
		let streams;
		try {
			streams = await import('node:stream/web');
		} catch {
			streams = await import('web-streams-polyfill/ponyfill');
		}
		globalThis.ReadableStream = streams.ReadableStream;
	});
	beforeEach(() => {
		options.errorBoundaries = true;
	});
	afterEach(() => {
		options.errorBoundaries = false;
	});

	async function drain(stream) {
		const reader = stream.getReader();
		const decoder = new TextDecoder();
		let out = '';
		for (;;) {
			const { done, value } = await reader.read();
			if (done) return out;
			out += decoder.decode(value);
		}
	}

	// Strip what differs between renders: boundary ids and the inline scripts.
	const normalize = (html) =>
		html
			.replace(/<script>[\s\S]*?<\/script>/g, '')
			.replace(/\$s(!?):\d+/g, '$s$1')
			.replace(/ data-target="\d+"/g, '');

	function HookBoundary({ children }) {
		const [error] = useErrorBoundary();
		return error ? <i>caught {String(error.message)}</i> : children;
	}
	class ClassBoundary extends Component {
		static getDerivedStateFromError(error) {
			return { error };
		}
		render() {
			const { error } = this.state;
			return error ? (
				<i>caught {String(error.message)}</i>
			) : (
				this.props.children
			);
		}
	}
	function NoBoundary({ children }) {
		return children;
	}
	function Wrapper({ children }) {
		return <section>{children}</section>;
	}
	function Thrower() {
		throw new Error('boom');
	}
	function Id() {
		return <b>{useId()}</b>;
	}

	for (const [name, Boundary] of [
		['useErrorBoundary', HookBoundary],
		['class boundary', ClassBoundary]
	]) {
		describe(name, () => {
			it('waits for a child that suspends instead of catching it', async () => {
				const { Suspender, suspended } = createSuspender();
				const promise = renderToStringAsync(
					<div>
						<Boundary>
							<Suspender />
						</Boundary>
					</div>
				);
				suspended.resolve();
				expect(await promise).to.equal(
					'<div><!--$s--><p>it works</p><!--/$s--></div>'
				);
			});

			it('leaves a suspension below it to a Suspense boundary', async () => {
				const { Suspender, suspended } = createSuspender();
				const promise = renderToStringAsync(
					<div>
						<Boundary>
							<Suspense fallback="loading">
								<Suspender />
							</Suspense>
						</Boundary>
					</div>
				);
				suspended.resolve();
				expect(await promise).to.equal(
					'<div><!--$s--><p>it works</p><!--/$s--></div>'
				);
			});

			it('catches an error thrown once a child resumes', async () => {
				const { suspended, getResolved } = createSuspender();
				function Late() {
					if (!getResolved()) throw suspended.promise;
					throw new Error('late');
				}
				const promise = renderToStringAsync(
					<div>
						<Boundary>
							<Late />
						</Boundary>
					</div>
				);
				suspended.resolve();
				expect(await promise).to.equal('<div><i>caught late</i></div>');
			});

			it('catches an error thrown once a child below a Suspense boundary resumes', async () => {
				const { suspended, getResolved } = createSuspender();
				function Late() {
					if (!getResolved()) throw suspended.promise;
					throw new Error('late');
				}
				const promise = renderToStringAsync(
					<div>
						<Boundary>
							<Suspense fallback="loading">
								<Late />
							</Suspense>
						</Boundary>
					</div>
				);
				suspended.resolve();
				expect(await promise).to.equal('<div><i>caught late</i></div>');
			});

			it('catches a suspension that rejects', async () => {
				let reject;
				const pending = new Promise((_, r) => (reject = r));
				function Rejecting() {
					throw pending;
				}
				const promise = renderToStringAsync(
					<div>
						<Boundary>
							<Rejecting />
						</Boundary>
					</div>
				);
				reject(new Error('rejected'));
				expect(await promise).to.equal('<div><i>caught rejected</i></div>');
			});

			it('streams a Suspense boundary below it', async () => {
				const { Suspender, suspended } = createSuspender();
				const errors = [];
				const stream = renderToReadableStream(
					<div>
						<Boundary>
							<Suspense fallback="loading">
								<Suspender />
							</Suspense>
						</Boundary>
					</div>,
					{ onError: (error) => errors.push(error) }
				);
				suspended.resolve();
				expect(normalize(await drain(stream))).to.equal(
					'<div><!--$s-->loading<!--/$s--></div><div hidden><preact-island hidden><p>it works</p></preact-island></div>'
				);
				expect(errors).to.deep.equal([]);
			});

			it('catches an error while streaming inside a Suspense boundary', async () => {
				const errors = [];
				const stream = renderToReadableStream(
					<div>
						<Suspense fallback="loading">
							<Boundary>
								<Wrapper>
									<Thrower />
								</Wrapper>
							</Boundary>
						</Suspense>
					</div>,
					{ onError: (error) => errors.push(error) }
				);
				expect(await drain(stream)).to.equal('<div><i>caught boom</i></div>');
				expect(errors).to.deep.equal([]);
			});

			it('keeps useId stable when a Suspense boundary below it streams', async () => {
				const render = async (Parent) => {
					const { Suspender, suspended } = createSuspender();
					const stream = renderToReadableStream(
						<div>
							<Id />
							<Parent>
								<Id />
								<Suspense fallback="loading">
									<Id />
									<Suspender />
									<Id />
								</Suspense>
								<Id />
							</Parent>
							<Id />
						</div>
					);
					suspended.resolve();
					return normalize(await drain(stream));
				};
				expect(await render(Boundary)).to.equal(await render(NoBoundary));
			});
		});
	}
});
