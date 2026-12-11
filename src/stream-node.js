import { PassThrough } from 'node:stream';
import { renderToChunks } from './lib/chunked.js';

/**
 * @typedef {object} RenderToPipeableStreamOptions
 * @property {() => void} [onShellReady]
 * @property {(error) => void} [onShellError]
 * @property {() => void} [onAllReady]
 * @property {(error) => void} [onError]
 * @property {string} [identifierPrefix]
 */

/**
 * @typedef {object} PipeableStream
 * @property {() => void} abort
 * @property {<T extends import('stream').Writable>(writable: T) => T} pipe
 */

/**
 * @param {import('preact').VNode} vnode
 * @param {RenderToPipeableStreamOptions} options
 * @param {any} [context]
 * @returns {PipeableStream}
 */
export function renderToPipeableStream(vnode, options, context) {
	const encoder = new TextEncoder('utf-8');

	const controller = new AbortController();
	const stream = new PassThrough();
	let shellReady = false;
	// Deferred so `pipe` can be called from it, but never after `onAllReady`.
	const flushShellReady = () => {
		if (shellReady && options.onShellReady) options.onShellReady();
		shellReady = false;
	};

	renderToChunks(vnode, {
		context,
		abortSignal: controller.signal,
		nonce: options.nonce,
		identifierPrefix: options.identifierPrefix,
		onError: options.onError,
		onShellReady() {
			shellReady = true;
		},
		onWrite(s) {
			stream.write(encoder.encode(s));
		}
	})
		.then(() => {
			flushShellReady();
			if (options.onAllReady) options.onAllReady();
			stream.end();
		})
		.catch((error) => {
			stream.destroy();
			(options.onError || console.error)(error);
			if (options.onShellError) options.onShellError(error);
		});

	Promise.resolve().then(flushShellReady);

	/**
	 * @param {unknown} [reason]
	 */
	function abort(
		reason = new Error('The render was aborted by the server without a reason.')
	) {
		// Remix/React-Router will always call abort after a timeout, even on success
		if (stream.closed || controller.signal.aborted) return;

		// Pending boundaries are reported, handed to the client and the
		// response ends.
		controller.abort(reason);
	}

	return {
		abort,
		/**
		 * @template {import("stream").Writable} T
		 * @param {T} writable
		 * @returns {T}
		 */
		pipe(writable) {
			stream.pipe(writable, { end: true });
			// Compression middleware buffers until it is told to flush. This runs
			// after pipe's own listener, once a tick's chunks reached the writable.
			if (typeof writable.flush == 'function') {
				let scheduled = false;
				stream.on('data', () => {
					if (scheduled) return;
					scheduled = true;
					setImmediate(() => {
						scheduled = false;
						if (!writable.destroyed && !writable.writableEnded) {
							writable.flush();
						}
					});
				});
			}
			stream.once('close', () => {
				// onShellError may have answered with its own response already
				if (!stream.readableEnded && !writable.writableEnded) {
					writable.destroy();
				}
			});
			writable.once('close', () => {
				if (!writable.writableFinished) {
					abort(new Error('The destination stream closed early.'));
				}
			});
			return writable;
		}
	};
}
