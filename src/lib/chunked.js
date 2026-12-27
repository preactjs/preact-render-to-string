import { Fragment } from 'preact';
import { renderToString } from '../index.js';
import { CHILD_DID_SUSPEND, COMPONENT, MASK, PARENT } from './constants.js';
import { Deferred } from './util.js';
import {
	createInitScript,
	createSubtree,
	createClientRenderInstruction
} from './client.js';
import { isRecoverable } from './recoverable.js';

/**
 * @param {VNode} vnode
 * @param {RenderToChunksOptions} options
 * @returns {Promise<void>}
 */
export async function renderToChunks(
	vnode,
	{ context, onWrite, onError, onShellReady, abortSignal, nonce }
) {
	context = context || {};

	/** @type {RendererState} */
	const renderer = {
		start: Date.now(),
		abortSignal,
		onWrite,
		onError: handleError,
		reportError: onError || console.error,
		suspended: [],
		markup: new Map(),
		contexts: new Map(),
		takeMarkup,
		rendering: true,
		nonce
	};

	// Aborted before the shell could render, like a shell error.
	if (abortSignal && abortSignal.aborted) throw abortSignal.reason;

	try {
		// Synchronously render the shell
		// @ts-ignore - using third internal RendererState argument
		const shell = renderToString(vnode, context, renderer);
		renderer.rendering = false;
		if (onShellReady) onShellReady();

		const prefix = shell.trimStart().startsWith('<html')
			? '<!DOCTYPE html>'
			: '';
		// Wait for any suspended sub-trees if there are any
		const len = renderer.suspended.length;
		if (len > 0) {
			// When rendering a full HTML document, the shell ends with </body></html>.
			// Inserting the deferred <div hidden> wrapper after </html> is invalid HTML
			// and causes browsers to reject the content. Instead, we inject the deferred
			// content before the closing tags, then emit them last.
			const docSuffixIndex = getDocumentClosingTagsIndex(shell);
			const initialWrite =
				docSuffixIndex !== -1 ? shell.slice(0, docSuffixIndex) : shell;
			onWrite(prefix + initialWrite);
			onWrite('<div hidden>');
			onWrite(createInitScript(nonce));
			// We should keep checking all promises
			await forkPromises(renderer);
			onWrite('</div>');
			if (docSuffixIndex !== -1) onWrite(shell.slice(docSuffixIndex));
		} else {
			onWrite(prefix + shell);
		}
	} finally {
		for (const pending of renderer.suspended)
			finishPending(pending, pending.resolve);
		const unmounted = renderer.flushUnmounts && renderer.flushUnmounts();
		if (unmounted) renderer.reportError(unmounted.error);
	}
}

/**
 * If the shell ends with </body></html> (full document rendering), return that
 * suffix so it can be emitted *after* the deferred content, keeping the HTML valid.
 * @param {string} html
 * @returns {number}
 */
function getDocumentClosingTagsIndex(html) {
	return html.lastIndexOf('</body>');
}

async function forkPromises(renderer) {
	if (renderer.suspended.length > 0) {
		const suspensions = [...renderer.suspended];
		await Promise.all(renderer.suspended.map((s) => s.promise));
		renderer.suspended = renderer.suspended.filter(
			(s) => !suspensions.includes(s)
		);
		await forkPromises(renderer);
	}
}

/** Only Suspense-like classes (compat's Suspense) are boundaries, not
 * components that set `_childDidSuspend` on the instance (preact-iso). */
function isBoundary(vnode) {
	const proto = vnode.type && vnode.type.prototype;
	return !!(proto && proto[CHILD_DID_SUSPEND]);
}

/** @type {RendererErrorHandler} */
function handleError(error, vnode, renderChild) {
	const recoverable = isRecoverable(error);
	const suspended = !recoverable && error && error.then;

	// Recoverables reach this handler at the boundary itself. Promise retries
	// can reach it from a descendant, just like their initial suspension.
	const caught = vnode;
	if (!recoverable || !isBoundary(vnode)) {
		while ((vnode = vnode[PARENT]) && !isBoundary(vnode));
	}
	if (!vnode) throw error;
	// The range has to cover all of the boundary's children, not just the
	// component that caught: hand the markup to the boundary's own frame and
	// let the siblings render (and suspend) in this pass.
	const defer = caught != vnode && this.rendering;

	const id = vnode.__v;
	const ctx = this.contexts.get(vnode);
	const found = this.suspended.find((x) => x.id === id && x.renderer);

	// An error below a boundary is reported and the boundary is left to the
	// client, the same goes for anything that suspends after an abort.
	const aborted = this.abortSignal && this.abortSignal.aborted;
	if (!suspended || aborted) {
		if (!recoverable && !suspended) this.reportError(error);
		abandon(this, vnode);
		if (found && !this.markup.has(vnode)) {
			if (!aborted) this.onWrite(createClientRenderInstruction(id, this.nonce));
			return '';
		}
		const html = `<!--$s!:${id}-->${renderFallback(vnode, renderChild, ctx)}<!--/$s:${id}-->`;
		if (!defer) return html;
		this.markup.set(vnode, html);
		return '';
	}

	const completion = new Deferred();
	const pending = {
		id,
		vnode,
		renderer: this,
		renderChild,
		context: ctx,
		promise: completion.promise,
		resolve: completion.resolve,
		abort: null
	};
	this.suspended.push(pending);
	if (this.abortSignal) {
		pending.abort = abortPending.bind(null, pending);
		this.abortSignal.addEventListener('abort', pending.abort);
	}

	Promise.resolve(error)
		.then(retryPending.bind(null, pending), rejectPending.bind(null, pending))
		.catch(failPending.bind(null, pending))
		.then(
			finishPending.bind(null, pending, completion.resolve),
			finishPending.bind(null, pending, completion.reject)
		);

	if (found) return '';
	const html = `<!--$s:${id}-->${renderFallback(vnode, renderChild, ctx)}<!--/$s:${id}-->`;
	if (!defer) return html;
	this.markup.set(vnode, html);
	return '';
}

/**
 * Errors in a fallback belong to the boundary's parent, but like on the client
 * its ids come from the boundary, so they don't shift the ids after it.
 * @param {VNode} boundary
 * @param {(child: any, parent: VNode, context: any) => string} renderChild
 * @param {any} context
 */
function renderFallback(boundary, renderChild, context) {
	const mask = boundary[COMPONENT][MASK];
	const parent = mask
		? // h() would shift the ids of later vnodes
			{ type: Fragment, props: {}, [PARENT]: boundary[PARENT], [MASK]: mask }
		: boundary[PARENT];
	return renderChild(boundary.props.fallback, parent, context);
}

function retryPending(pending) {
	const renderer = pending.renderer;
	if (!renderer) return;
	const vnode = pending.vnode;
	const mask = vnode[COMPONENT][MASK];
	if (mask) mask[1] = 0;
	const suspendedCount = renderer.suspended.length;
	renderer.rendering = true;
	let child;
	try {
		child = pending.renderChild(vnode.props.children, vnode, pending.context);
	} finally {
		renderer.rendering = false;
	}
	const suspendedAgain = renderer.suspended
		.slice(suspendedCount)
		.some((s) => s.id === pending.id);
	if (pending.renderer && !suspendedAgain) {
		renderer.onWrite(createSubtree(pending.id, child));
	}
}

function rejectPending(pending, error) {
	if (!pending.renderer) return;
	if (!isRecoverable(error)) throw error;
	return handleError.call(
		pending.renderer,
		error,
		pending.vnode,
		pending.renderChild
	);
}

/**
 * A boundary that failed on the server is reported and left to the client,
 * the rest of the stream carries on.
 */
function failPending(pending, error) {
	const renderer = pending.renderer;
	if (!renderer) return;
	renderer.reportError(error);
	clientRender(pending);
}

function abortPending(pending) {
	const renderer = pending.renderer;
	if (!renderer) return;
	renderer.reportError(renderer.abortSignal.reason);
	clientRender(pending);
}

/** Hand a flushed fallback, and the work below it, over to the client. */
function clientRender(pending) {
	const renderer = pending.renderer;
	if (!renderer) return;
	const id = pending.id;
	abandon(renderer, pending.vnode);
	renderer.onWrite(createClientRenderInstruction(id, renderer.nonce));
}

/**
 * The boundary's content was discarded for its fallback: the boundaries found
 * inside it are rendered again when it retries.
 * @this {RendererState}
 */
function takeMarkup(vnode) {
	const markup = this.markup.get(vnode);
	this.markup.delete(vnode);
	for (const pending of this.suspended) {
		let parent = pending.vnode;
		if (parent === vnode) continue;
		while (parent && parent !== vnode) parent = parent[PARENT];
		if (parent) finishPending(pending, pending.resolve);
	}
	return markup;
}

/** Complete the pending work at or below a boundary without streaming it. */
function abandon(renderer, vnode) {
	for (const pending of renderer.suspended) {
		let parent = pending.vnode;
		while (parent && parent !== vnode) parent = parent[PARENT];
		if (parent) finishPending(pending, pending.resolve);
	}
}

function finishPending(pending, settle, value) {
	const renderer = pending.renderer;
	if (!renderer) return;
	if (renderer.abortSignal && pending.abort) {
		renderer.abortSignal.removeEventListener('abort', pending.abort);
	}
	pending.vnode = pending.renderer = pending.renderChild = null;
	pending.abort = null;
	settle(value);
}
