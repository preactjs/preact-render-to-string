import { renderToStringAsync } from '../../src/index.js';
import { renderToChunks } from '../../src/lib/chunked';
import { h, options } from 'preact';
import { Suspense, lazy } from 'preact/compat';
import { expect, describe, it } from 'vitest';

const RECOVERABLE = Symbol.for('react.recoverable');

/**
 * Mimics a module like `@preact/signals` or `preact/hooks` that is first
 * imported by a lazily loaded chunk and registers an option hook when it
 * evaluates, i.e. while the render is suspended.
 * @param {(vnode: any) => void} hook
 */
function installRenderHook(hook) {
	const old = options.__r;
	options.__r = (vnode) => {
		hook(vnode);
		if (old) old(vnode);
	};
	return () => (options.__r = old);
}

describe('renderToStringAsync with lazily registered option hooks', () => {
	it('should call option hooks registered while a render is suspended', async () => {
		let uninstall;
		let current;
		const Lazy = lazy(async () => {
			await Promise.resolve();
			uninstall = installRenderHook((vnode) => (current = vnode.__c));
			return {
				default: function Child() {
					return <p>{current === this ? 'hooked' : 'missed'}</p>;
				}
			};
		});

		try {
			const html = await renderToStringAsync(
				<Suspense fallback={null}>
					<Lazy />
				</Suspense>
			);
			expect(html).to.equal('<!--$s--><p>hooked</p><!--/$s-->');
		} finally {
			if (uninstall) uninstall();
		}
	});

	it('should call option hooks registered while a streamed boundary is suspended', async () => {
		let uninstall;
		let current;
		const Lazy = lazy(async () => {
			await Promise.resolve();
			uninstall = installRenderHook((vnode) => (current = vnode.__c));
			return {
				default: function Child() {
					return <p>{current === this ? 'hooked' : 'missed'}</p>;
				}
			};
		});

		const result = [];
		try {
			await renderToChunks(
				<div>
					<Suspense fallback="loading...">
						<Lazy />
					</Suspense>
				</div>,
				{ onWrite: (s) => result.push(s) }
			);
		} finally {
			if (uninstall) uninstall();
		}

		const html = result.join('');
		expect(html).to.contain('<p>hooked</p>');
		expect(html).not.to.contain('missed');
	});

	it('should call option hooks registered while suspended when rendering a fallback', async () => {
		let uninstall;
		let current;
		let ready = false;
		const loaded = Promise.resolve().then(() => {
			ready = true;
			uninstall = installRenderHook((vnode) => (current = vnode.__c));
		});

		// Suspends first, then bails out to the fallback once the promise settles
		function Pending() {
			if (!ready) throw loaded;
			throw { $$typeof: RECOVERABLE };
		}
		function Fallback() {
			return <b>{current === this ? 'hooked' : 'missed'}</b>;
		}

		try {
			const html = await renderToStringAsync(
				<Suspense fallback={<Fallback />}>
					<Pending />
				</Suspense>
			);
			expect(html).to.contain('<b>hooked</b>');
		} finally {
			if (uninstall) uninstall();
		}
	});

	it('should render components that depend on state set by a lazily registered render hook', async () => {
		// Like `@preact/signals`: its render hook attaches an updater to the
		// component, which the component rendered for a signal next to text
		// (`<p>Count: {count}</p>`) reads during render.
		let uninstall;
		const Lazy = lazy(async () => {
			await Promise.resolve();
			uninstall = installRenderHook((vnode) => {
				if (vnode.__c) vnode.__c._updater = { value: 0 };
			});
			function ReactiveText() {
				return String(this._updater.value);
			}
			return {
				default: () => <p>Count: {h(ReactiveText)}</p>
			};
		});

		try {
			const html = await renderToStringAsync(
				<Suspense fallback={null}>
					<Lazy />
				</Suspense>
			);
			expect(html).to.equal('<!--$s--><p>Count: 0</p><!--/$s-->');
		} finally {
			if (uninstall) uninstall();
		}
	});
});
