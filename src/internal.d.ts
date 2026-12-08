import { ComponentChildren, ComponentChild, VNode } from 'preact';

interface Suspended {
	id: string;
	promise: Promise<any>;
	resolve: () => void;
	vnode: VNode | null;
	renderer: RendererState | null;
	renderChild:
		| ((child: ComponentChildren, parent: ComponentChild) => string)
		| null;
	abort: (() => void) | null;
}

interface RendererErrorHandler {
	(
		this: RendererState,
		error: any,
		vnode: VNode<{ fallback: any }>,
		renderChild: (child: ComponentChildren, parent: ComponentChild) => string
	): string | undefined;
}

interface RendererState {
	start: number;
	reportError: (error: any) => void;
	nonce?: string;
	suspended: Suspended[];
	abortSignal?: AbortSignal | undefined;
	onWrite: (str: string) => void;
	onError?: RendererErrorHandler;
	/** Runs the deferred `options.unmount` calls once the stream is done. */
	flushUnmounts?: () => { error: any } | undefined;
}

interface CapturedHooks {
	beforeDiff?: (vnode: VNode) => void;
	afterDiff?: (vnode: VNode) => void;
	renderHook?: (vnode: VNode) => void;
	unmountHook?: (vnode: VNode) => void;
	rootHook?: (vnode: VNode, parentDom: any) => void;
	commitHook?: (vnode: VNode, commitQueue: any[]) => void;
	catchError?: (error: any, vnode: VNode) => void;
	errorBoundaries?: boolean;
	/**
	 * Components to unmount at the end of an async or streaming render, as
	 * `vnode, component` pairs.
	 */
	unmounts?: any[];
	/** Component instances already in `unmounts`. */
	deferred?: Set<any>;
	/** Set once an async or streaming render has settled and unmounted. */
	done?: boolean;
	/** Error boundaries a streaming render is synchronously rendering below. */
	boundaries?: number;
}

interface RenderToChunksOptions {
	context?: any;
	onError?: (error: any) => void;
	onShellReady?: () => void;
	onWrite: (str: string) => void;
	abortSignal?: AbortSignal;
	nonce?: string;
}
