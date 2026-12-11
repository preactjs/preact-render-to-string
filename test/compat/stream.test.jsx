/*global globalThis*/
import { h } from 'preact';
import { version } from 'preact/package.json';
import { expect, beforeAll, describe, it } from 'vitest';
import { Suspense, useId } from 'preact/compat';
import { createSubtree, createInitScript } from '../../src/lib/client';
import { renderToReadableStream } from '../../src/stream';
import { Deferred } from '../../src/lib/util';
import { createSuspender } from '../utils';

/**
 * @param {ReadableStream} input
 */
function createSink(input) {
	const decoder = new TextDecoder('utf-8');
	const queuingStrategy = new CountQueuingStrategy({ highWaterMark: 1 });

	const def = new Deferred();
	const result = [];

	const stream = new WritableStream(
		{
			// Implement the sink
			write(chunk) {
				result.push(decoder.decode(chunk));
			},
			close() {
				def.resolve(result);
			},
			abort(err) {
				def.reject(err);
			}
		},
		queuingStrategy
	);

	input.pipeTo(stream);

	return {
		promise: def.promise,
		stream
	};
}

describe('renderToReadableStream', () => {
	beforeAll(async () => {
		// attempt to use native web streams in Node 18, otherwise fall back to a polyfill:
		let streams;
		try {
			streams = await import('node:stream/web');
		} catch {
			streams = await import('web-streams-polyfill/ponyfill');
		}
		const { ReadableStream, WritableStream, CountQueuingStrategy } = streams;

		globalThis.ReadableStream = ReadableStream;
		globalThis.WritableStream = WritableStream;
		globalThis.CountQueuingStrategy = CountQueuingStrategy;
	});

	it('should render non-suspended JSX in one go', async () => {
		const stream = await renderToReadableStream(<div class="foo">bar</div>);
		const sink = createSink(stream);
		const result = await sink.promise;

		expect(result).to.deep.equal(['<div class="foo">bar</div>']);
	});

	it('should render fallback + attach loaded subtree on suspend', async () => {
		const { Suspender, suspended } = createSuspender();

		const stream = renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			undefined,
			{ onWrite: (s) => result.push(s) }
		);
		const sink = createSink(stream);
		suspended.resolve();

		const result = await sink.promise;

		expect(result).toEqual([
			'<div><!--$s:5-->loading...<!--/$s:5--></div>',
			'<div hidden>',
			createInitScript(),
			createSubtree('5', '<p>it works</p>'),
			'</div>'
		]);
	});

	it('should call onError for a failing boundary and still close the stream', async () => {
		const { suspended, getResolved } = createSuspender();
		const error = new Error('render failed');
		function Thrower() {
			if (!getResolved()) throw suspended.promise;
			throw error;
		}
		const errors = [];
		const stream = renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Thrower />
				</Suspense>
			</div>,
			{ onError: (e) => errors.push(e) }
		);
		const sink = createSink(stream);
		suspended.resolve();

		const html = (await sink.promise).join('');
		await stream.allReady;
		expect(errors).to.deep.equal([error]);
		expect(html).to.contain('$s!:');
		expect(html).not.to.contain('undefined');
	});

	it('should start ids with the identifierPrefix', async () => {
		// Preact 10's useId puts its own `P` in front
		const p = version.startsWith('10.') ? 'P' : '';
		const Id = () => <p>{useId()}</p>;
		const stream = renderToReadableStream(<Id />, { identifierPrefix: 'a-' });
		const result = await createSink(stream).promise;

		expect(result).to.deep.equal([`<p>${p}a-P0-0</p>`]);
	});

	it('should stop rendering when the consumer cancels', async () => {
		const { Suspender, suspended } = createSuspender();
		const errors = [];
		const stream = renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ onError: (e) => errors.push(e) }
		);
		const reader = stream.getReader();
		await reader.read();
		const reason = new Error('client left');
		await reader.cancel(reason);
		suspended.resolve();

		await stream.allReady;
		expect(errors).to.deep.equal([reason]);
	});

	it('should fail the render when the signal is already aborted', async () => {
		const { Suspender } = createSuspender();
		const controller = new AbortController();
		const reason = new Error('too late');
		controller.abort(reason);
		const errors = [];
		const stream = renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ signal: controller.signal, onError: (e) => errors.push(e) }
		);

		let rejection;
		await stream.allReady.catch((e) => (rejection = e));
		expect(rejection).to.equal(reason);
		expect(errors).to.deep.equal([reason]);
	});

	it('should report a shell error', async () => {
		const error = new Error('shell failed');
		function Thrower() {
			throw error;
		}
		const errors = [];
		const stream = renderToReadableStream(<Thrower />, {
			onError: (e) => errors.push(e)
		});

		let rejection;
		await stream.allReady.catch((e) => (rejection = e));
		expect(rejection).to.equal(error);
		expect(errors).to.deep.equal([error]);
	});

	it('should end the stream when the signal aborts', async () => {
		const { Suspender } = createSuspender();
		const controller = new AbortController();
		const errors = [];
		const stream = renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ signal: controller.signal, onError: (e) => errors.push(e) }
		);
		const sink = createSink(stream);
		const reason = new Error('timeout');
		controller.abort(reason);

		const html = (await sink.promise).join('');
		expect(errors).to.deep.equal([reason]);
		expect(html).to.contain('$s!:');
		expect(html.endsWith('</div>')).to.equal(true);
	});

	it('should include the nonce attribute on the init script when a nonce is provided', async () => {
		const { Suspender, suspended } = createSuspender();

		const stream = await renderToReadableStream(
			<div>
				<Suspense fallback="loading...">
					<Suspender />
				</Suspense>
			</div>,
			{ nonce: 'r4nd0m-nonce' }
		);
		const sink = createSink(stream);
		suspended.resolve();

		const result = await sink.promise;

		expect(result.join('')).to.contain('<script nonce="r4nd0m-nonce">');
		expect(result.join('')).to.not.contain('<script>');
	});

	it('should replace the fallback when suspended content resolves empty', async () => {
		const { Suspender, suspended } = createSuspender();
		const stream = renderToReadableStream(
			<Suspense fallback="loading...">
				<Suspender>{null}</Suspender>
			</Suspense>
		);
		const sink = createSink(stream);
		suspended.resolve();

		const result = await sink.promise;
		const id = result[0].match(/\$s:(\d+)/)[1];
		expect(result).toEqual([
			`<!--$s:${id}-->loading...<!--/$s:${id}-->`,
			'<div hidden>',
			createInitScript(),
			createSubtree(id, ''),
			'</div>'
		]);
	});
});
