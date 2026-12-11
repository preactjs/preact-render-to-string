import { VNode } from 'preact';

interface RenderStream extends ReadableStream<Uint8Array> {
	allReady: Promise<void>;
}

interface RenderToReadableStreamOptions {
	nonce?: string;
	/** Prefix for the ids `useId` generates, unique to each render on a page */
	identifierPrefix?: string;
	/** Called for every render error and for every boundary left to the client by an abort. */
	onError?: (error: any) => void;
	/** Aborting hands the pending boundaries to the client and ends the stream. */
	signal?: AbortSignal;
}

export function renderToReadableStream<P = {}>(
	vnode: VNode<P>,
	options?: RenderToReadableStreamOptions,
	context?: any
): RenderStream;
