import { VNode } from 'preact';

export interface RenderOptions {
	/** Prefix for the ids `useId` generates, unique to each render on a page */
	identifierPrefix?: string;
}

export default function renderToString<P = {}>(
	vnode: VNode<P>,
	context?: any,
	options?: RenderOptions
): string;

export function render<P = {}>(
	vnode: VNode<P>,
	context?: any,
	options?: RenderOptions
): string;
export function renderToString<P = {}>(
	vnode: VNode<P>,
	context?: any,
	options?: RenderOptions
): string;
export function renderToStringAsync<P = {}>(
	vnode: VNode<P>,
	context?: any,
	options?: RenderOptions
): string | Promise<string>;
export function renderToStaticMarkup<P = {}>(
	vnode: VNode<P>,
	context?: any,
	options?: RenderOptions
): string;
