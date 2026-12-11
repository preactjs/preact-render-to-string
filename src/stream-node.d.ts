import { VNode } from 'preact';
import { Writable } from 'node:stream';

interface RenderToPipeableStreamOptions {
	nonce?: string;
	/** Prefix for the ids `useId` generates, unique to each render on a page */
	identifierPrefix?: string;
	onShellReady?: () => void;
	onAllReady?: () => void;
	/** Called when the shell fails to render, nothing is streamed. */
	onShellError?: (error: any) => void;
	/** Called for every render error and for every boundary left to the client by an abort. */
	onError?: (error: any) => void;
}

interface PipeableStream {
	abort: (reason?: unknown) => void;
	pipe: <T extends Writable>(writable: T) => T;
}

export function renderToPipeableStream<P = {}>(
	vnode: VNode<P>,
	options: RenderToPipeableStreamOptions,
	context?: any
): PipeableStream;
