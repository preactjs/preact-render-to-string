import { isRecoverable } from './lib/recoverable.js';
import {
	encodeEntities,
	styleObjToCss,
	UNSAFE_NAME,
	NAMESPACE_REPLACE_REGEX,
	HTML_LOWER_CASE,
	HTML_ENUMERATED,
	SVG_CAMEL_CASE,
	createComponent,
	setDirty,
	unsetDirty,
	isDirty
} from './lib/util.js';
import { options, h, Fragment, isValidElement } from 'preact';
import {
	CHILDREN,
	COMMIT,
	COMPONENT,
	DIFF,
	DIFFED,
	NEXT_STATE,
	PARENT,
	RENDER,
	ROOT,
	SKIP_EFFECTS,
	VNODE,
	CATCH_ERROR,
	CHILD_DID_SUSPEND,
	MASK
} from './lib/constants.js';

const EMPTY_OBJ = {};
const EMPTY_ARR = [];
const isArray = Array.isArray;
const assign = Object.assign;
const EMPTY_STR = '';
const BEGIN_SUSPENSE_DENOMINATOR = '<!--$s-->';
const END_SUSPENSE_DENOMINATOR = '<!--/$s-->';

/**
 * Wraps a render result with suspense boundary markers, handling all possible
 * return types from _renderToString: string, Array, or Promise.
 * @param {string | Array | Promise} result
 * @returns {string | Array | Promise}
 */
function wrapWithSuspenseMarkers(result, clientOnly = false) {
	const start = clientOnly ? '<!--$s!-->' : BEGIN_SUSPENSE_DENOMINATOR;
	if (isArray(result)) {
		result.unshift(start);
		result.push(END_SUSPENSE_DENOMINATOR);
		return result;
	}
	if (result && typeof result.then === 'function') {
		return result.then((value) => wrapWithSuspenseMarkers(value, clientOnly));
	}
	return start + result + END_SUSPENSE_DENOMINATOR;
}

/**
 * Capture the Preact option hooks used by a render so suspended subtrees don't
 * observe hooks installed by another render before they resume.
 * @returns {CapturedHooks}
 */
function captureHooks() {
	return {
		beforeDiff: options[DIFF],
		afterDiff: options[DIFFED],
		renderHook: options[RENDER],
		unmountHook: options.unmount,
		rootHook: options[ROOT],
		commitHook: options[COMMIT],
		catchError: options[CATCH_ERROR],
		errorBoundaries: options.errorBoundaries
	};
}

/**
 * Effects must only be skipped while a synchronous portion of a render is
 * running. Keeping this flag set while awaiting Suspense would leak it into
 * concurrent work and allow overlapping renders to restore a stale value.
 * @template T
 * @param {() => T} render
 * @returns {T}
 */
function withSkipEffects(render) {
	const previousSkipEffects = options[SKIP_EFFECTS];
	options[SKIP_EFFECTS] = true;

	try {
		return render();
	} finally {
		options[SKIP_EFFECTS] = previousSkipEffects;
	}
}

/**
 * Render Preact JSX + Components to an HTML string.
 * @param {VNode} vnode	JSX Element / VNode to render
 * @param {Object} [context={}] Initial root context object
 * @param {RendererState} [_rendererState] for internal use
 * @returns {string} serialized HTML
 */
export function renderToString(vnode, context, _rendererState) {
	const hooks = captureHooks();
	if (_rendererState && hooks.unmountHook) {
		// Streamed boundaries keep rendering after this returns, so unmount
		// once the whole stream is done instead.
		hooks.unmounts = [];
		_rendererState.flushUnmounts = () => flushUnmounts(hooks);
	}

	try {
		const rendered = withSkipEffects(() => {
			const parent = h(Fragment, null);
			parent[CHILDREN] = [vnode];
			if (hooks.rootHook) {
				hooks.rootHook(vnode, { [CHILDREN]: parent, nodeType: 1 });
			}

			return _renderToString(
				vnode,
				context || EMPTY_OBJ,
				false,
				undefined,
				parent,
				false,
				_rendererState,
				hooks
			);
		});

		if (isArray(rendered)) {
			return rendered.join(EMPTY_STR);
		}
		return rendered;
	} catch (e) {
		if (e.then) {
			throw new Error('Use "renderToStringAsync" for suspenseful rendering.');
		}

		throw e;
	} finally {
		// options._commit, we don't schedule any effects in this library right now,
		// so we can pass an empty queue to this hook.
		if (hooks.commitHook) {
			withSkipEffects(() => hooks.commitHook(vnode, EMPTY_ARR));
		}
		EMPTY_ARR.length = 0;
	}
}

/**
 * Render Preact JSX + Components to an HTML string.
 * @param {VNode} vnode	JSX Element / VNode to render
 * @param {Object} [context={}] Initial root context object
 * @returns {string} serialized HTML
 */
export async function renderToStringAsync(vnode, context) {
	const hooks = captureHooks();
	// Suspended subtrees resume after their ancestors have returned, so
	// unmount everything once the whole render is done.
	if (hooks.unmountHook) hooks.unmounts = [];

	let html, unmounted;
	try {
		const rendered = withSkipEffects(() => {
			const parent = h(Fragment, null);
			parent[CHILDREN] = [vnode];
			if (hooks.rootHook) {
				hooks.rootHook(vnode, { [CHILDREN]: parent, nodeType: 1 });
			}

			return _renderToString(
				vnode,
				context || EMPTY_OBJ,
				false,
				undefined,
				parent,
				true,
				undefined,
				hooks
			);
		});

		html = await resolveRenderResult(rendered);
	} finally {
		unmounted = flushUnmounts(hooks);
		// options._commit, we don't schedule any effects in this library right now,
		// so we can pass an empty queue to this hook.
		if (hooks.commitHook) {
			withSkipEffects(() => hooks.commitHook(vnode, EMPTY_ARR));
		}
		EMPTY_ARR.length = 0;
	}

	// Only reached when the render succeeded, a failed one keeps its own error.
	if (unmounted) throw unmounted.error;
	return html;
}

/**
 * @param {RendererState | undefined | false} renderer
 * @returns {number}
 */
function countSuspended(renderer) {
	return renderer && renderer.suspended ? renderer.suspended.length : 0;
}

/**
 * Unmount a component whose subtree is done. In async and streaming renders,
 * one with a pending boundary below it waits for the end of the render, and
 * so do class instances, which a retry can render again. Deferring too much
 * is harmless, so this only checks whether the subtree returned something
 * pending or registered a streamed boundary.
 * @param {VNode} vnode
 * @param {any} component
 * @param {any} result What rendering the children returned
 * @param {RendererState | undefined | false} renderer
 * @param {number} suspendedBefore Pending boundaries before the children rendered
 * @param {CapturedHooks} hooks
 */
function unmountOrDefer(
	vnode,
	component,
	result,
	renderer,
	suspendedBefore,
	hooks
) {
	if (
		hooks.unmounts &&
		(typeof result != 'string' ||
			countSuspended(renderer) != suspendedBefore ||
			(component && component.render))
	) {
		deferUnmount(vnode, component, hooks);
	} else {
		hooks.unmountHook(vnode);
	}
}

/**
 * @param {VNode} vnode
 * @param {any} component
 * @param {CapturedHooks} hooks
 */
function deferUnmount(vnode, component, hooks) {
	// Class instances are reused when the same vnode renders again, function
	// components get a new one each time.
	if (component && component.render) {
		const deferred = hooks.deferred || (hooks.deferred = new Set());
		if (deferred.has(component)) return;
		deferred.add(component);
	}
	hooks.unmounts.push(vnode, component);
}

/**
 * Call `options.unmount` for every component whose unmount was deferred to
 * the end of the render, each with the instance it rendered with.
 * @param {CapturedHooks} hooks
 * @returns {{ error: any } | undefined} The first error a hook threw
 */
function flushUnmounts(hooks) {
	// Retries still in flight belong to output that was already settled.
	hooks.done = true;
	const list = hooks.unmounts;
	if (!list) return;
	hooks.unmounts = hooks.deferred = undefined;

	let failure;
	withSkipEffects(() => {
		// In the order they were deferred.
		for (let i = 0; i < list.length; i += 2) {
			const vnode = list[i];
			const component = list[i + 1];
			const current = vnode[COMPONENT];
			vnode[COMPONENT] = component;
			try {
				hooks.unmountHook(vnode);
			} catch (error) {
				if (!failure) failure = { error };
			} finally {
				vnode[COMPONENT] = current;
			}
		}
	});
	return failure;
}

/**
 * Render `rendered` again once the thenable a descendant threw resolves, and
 * again for every suspension after that. Used by async renders only.
 * @returns {Promise<any>}
 */
function retrySuspended(
	thenable,
	rendered,
	context,
	isSvgMode,
	selectValue,
	vnode,
	renderer,
	hooks,
	mask
) {
	const renderNestedChildren = () => {
		// The render already settled, e.g. a sibling failed it.
		if (hooks.done) return EMPTY_STR;
		if (mask) mask[1] = 0;
		try {
			const result = withSkipEffects(() =>
				_renderToString(
					rendered,
					context,
					isSvgMode,
					selectValue,
					vnode,
					true,
					renderer,
					hooks
				)
			);
			return vnode._suspended ? wrapWithSuspenseMarkers(result) : result;
		} catch (e) {
			if (!e || typeof e.then != 'function') throw e;

			return e.then(renderNestedChildren);
		}
	};

	return thenable.then(renderNestedChildren);
}

/**
 * Render a function component, re-rendering it while a hook invalidates it
 * during rendering (up to 25 times) to allow "settling" of memoized states.
 * Note:
 *   This will need to be updated for Preact 11 to use internal.flags rather than component._dirty:
 *   https://github.com/preactjs/preact/blob/d4ca6fdb19bc715e49fd144e69f7296b2f4daa40/src/diff/component.js#L35-L44
 */
function renderFunctionComponent(vnode, component, cctx, asyncMode, hooks) {
	let rendered;
	let count = 0;
	while (isDirty(component) && count++ < 25) {
		unsetDirty(component);

		if (hooks.renderHook) hooks.renderHook(vnode);

		try {
			rendered = vnode.type.call(component, vnode.props, cctx);
		} catch (error) {
			if (asyncMode && error && typeof error.then == 'function') {
				vnode._suspended = true;
			}
			// A retry renders a new instance, this one is done.
			if (hooks.unmounts) deferUnmount(vnode, component, hooks);

			throw error;
		}
	}

	setDirty(component);
	return rendered;
}

/**
 * @param {VNode} vnode
 * @param {Record<string, unknown>} context
 * @param {CapturedHooks} hooks
 */
function renderClassComponent(vnode, context, hooks, globalContext) {
	let type =
		/** @type {import("preact").ComponentClass<typeof vnode.props>} */ (
			vnode.type
		);

	let isMounting = true;
	let c;
	if (vnode[COMPONENT]) {
		isMounting = false;
		c = vnode[COMPONENT];
		c.state = c[NEXT_STATE];
	} else {
		c = new type(vnode.props, context);
	}

	vnode[COMPONENT] = c;
	c[VNODE] = vnode;

	c.props = vnode.props;
	c.context = context;
	// _globalContext, read by `use(Context)` in preact/compat
	c.__n = globalContext;

	// Turn off stateful rendering
	setDirty(c);

	if (c.state == null) c.state = EMPTY_OBJ;

	if (c[NEXT_STATE] == null) {
		c[NEXT_STATE] = c.state;
	}

	if (type.getDerivedStateFromProps) {
		c.state = assign(
			{},
			c.state,
			type.getDerivedStateFromProps(c.props, c.state)
		);
	} else if (isMounting && c.componentWillMount) {
		c.componentWillMount();

		// If the user called setState in cWM we need to flush pending,
		// state updates. This is the same behaviour in React.
		c.state = c[NEXT_STATE] !== c.state ? c[NEXT_STATE] : c.state;
	} else if (!isMounting && c.componentWillUpdate) {
		c.componentWillUpdate();
	}

	if (hooks.renderHook) hooks.renderHook(vnode);

	return c.render(c.props, c.state, context);
}

/**
 * Recursively render VNodes to HTML.
 * @param {VNode|any} vnode
 * @param {any} context
 * @param {boolean} isSvgMode
 * @param {any} selectValue
 * @param {VNode} parent
 * @param {boolean} asyncMode
 * @param {RendererState | undefined | false} renderer
 * @param {CapturedHooks} hooks
 * @returns {string | Promise<string> | (string | Promise<string>)[]}
 */
function _renderToString(
	vnode,
	context,
	isSvgMode,
	selectValue,
	parent,
	asyncMode,
	renderer,
	hooks
) {
	// Ignore non-rendered VNodes/values
	if (
		vnode == null ||
		vnode === true ||
		vnode === false ||
		vnode === EMPTY_STR
	) {
		return EMPTY_STR;
	}

	let vnodeType = typeof vnode;
	// Text VNodes: escape as HTML
	if (vnodeType != 'object') {
		if (vnodeType == 'function') return EMPTY_STR;
		return vnodeType == 'string' ? encodeEntities(vnode) : vnode + EMPTY_STR;
	}

	// Recurse into children / Arrays
	if (isArray(vnode)) {
		let rendered = EMPTY_STR,
			renderArray;
		parent[CHILDREN] = vnode;
		const vnodeLength = vnode.length;
		for (let i = 0; i < vnodeLength; i++) {
			let child = vnode[i];
			if (child == null || typeof child == 'boolean') continue;

			const childRender = _renderToString(
				child,
				context,
				isSvgMode,
				selectValue,
				parent,
				asyncMode,
				renderer,
				hooks
			);

			if (typeof childRender == 'string') {
				rendered = rendered + childRender;
			} else {
				if (!renderArray) {
					// oxlint-disable-next-line no-new-array
					renderArray = new Array(vnodeLength);
				}

				if (rendered) renderArray.push(rendered);

				rendered = EMPTY_STR;

				if (isArray(childRender)) {
					renderArray.push(...childRender);
				} else {
					renderArray.push(childRender);
				}
			}
		}

		if (renderArray) {
			if (rendered) renderArray.push(rendered);
			return renderArray;
		}

		return rendered;
	}

	if (!isValidElement(vnode)) return EMPTY_STR;

	vnode[PARENT] = parent;
	if (hooks.beforeDiff) hooks.beforeDiff(vnode);

	let type = vnode.type,
		props = vnode.props;

	// Invoke rendering on Components
	if (typeof type == 'function') {
		let cctx = context,
			contextType,
			rendered,
			component;
		if (type === Fragment) {
			// Serialized precompiled JSX.
			if ('tpl' in props) {
				let out = EMPTY_STR,
					outArray;
				for (let i = 0; i < props.tpl.length; i++) {
					out = out + props.tpl[i];

					if (props.exprs && i < props.exprs.length) {
						const value = props.exprs[i];
						if (value == null) continue;

						// Check if we're dealing with a vnode or an array of nodes
						if (
							typeof value == 'object' &&
							(isValidElement(value) || isArray(value))
						) {
							const exprRender = _renderToString(
								value,
								context,
								isSvgMode,
								selectValue,
								vnode,
								asyncMode,
								renderer,
								hooks
							);

							if (typeof exprRender == 'string') {
								out = out + exprRender;
							} else {
								// Suspended children in async mode render to an Array or
								// Promise, keep them in order with the surrounding parts
								if (!outArray) outArray = [];
								if (out) outArray.push(out);
								out = EMPTY_STR;

								if (isArray(exprRender)) {
									outArray.push(...exprRender);
								} else {
									outArray.push(exprRender);
								}
							}
						} else {
							// Values are pre-escaped by the JSX transform
							out = out + value;
						}
					}
				}

				if (outArray) {
					if (out) outArray.push(out);
					return outArray;
				}

				return out;
			} else if ('UNSTABLE_comment' in props) {
				// Fragments are the least used components of core that's why
				// branching here for comments has the least effect on perf.
				return '<!--' + encodeEntities(props.UNSTABLE_comment) + '-->';
			}

			rendered = props.children;
		} else {
			contextType = type.contextType;
			if (contextType != null) {
				let provider = context[contextType.__c];
				cctx = provider ? provider.props.value : contextType.__;
			}

			let isClassComponent =
				type.prototype && typeof type.prototype.render == 'function';
			if (isClassComponent) {
				rendered = /**#__NOINLINE__**/ renderClassComponent(
					vnode,
					cctx,
					hooks,
					context
				);
				component = vnode[COMPONENT];
			} else {
				vnode[COMPONENT] = component = /**#__NOINLINE__**/ createComponent(
					vnode,
					cctx,
					context
				);

				rendered = /**#__NOINLINE__**/ renderFunctionComponent(
					vnode,
					component,
					cctx,
					asyncMode,
					hooks
				);
			}

			if (component.getChildContext != null) {
				context = assign({}, context, component.getChildContext());
			}

			if (
				hooks.errorBoundaries &&
				// Function components can act as a boundary through `useErrorBoundary`,
				// which installs `componentDidCatch` on the component while rendering
				(isClassComponent
					? type.getDerivedStateFromError || component.componentDidCatch
					: component.componentDidCatch)
			) {
				// When a component returns a Fragment node we flatten it in core, so we
				// need to mirror that logic here too
				let isTopLevelFragment =
					rendered != null &&
					rendered.type === Fragment &&
					rendered.key == null &&
					rendered.props.tpl == null;
				rendered = isTopLevelFragment ? rendered.props.children : rendered;

				// Put this boundary in its error state, returns whether it renders
				// its fallback
				const catchError = (err) => {
					if (isClassComponent && type.getDerivedStateFromError) {
						component[NEXT_STATE] = type.getDerivedStateFromError(err);
					}

					// Function components are left dirty after rendering, reset that so
					// we only re-render when `useErrorBoundary` actually updated its state
					if (!isClassComponent) unsetDirty(component);

					if (component.componentDidCatch) {
						component.componentDidCatch(err, EMPTY_OBJ);
					}

					return isDirty(component);
				};

				const renderFallback = () => {
					let fallback;
					if (isClassComponent) {
						fallback = renderClassComponent(vnode, context, hooks);
						component = vnode[COMPONENT];
					} else {
						fallback = renderFunctionComponent(
							vnode,
							component,
							cctx,
							asyncMode,
							hooks
						);
					}

					let fallbackContext = context;
					if (component.getChildContext != null) {
						fallbackContext = assign({}, context, component.getChildContext());
					}

					let isTopLevelFragment =
						fallback != null &&
						fallback.type === Fragment &&
						fallback.key == null &&
						fallback.props.tpl == null;
					fallback = isTopLevelFragment ? fallback.props.children : fallback;

					return _renderToString(
						fallback,
						fallbackContext,
						isSvgMode,
						selectValue,
						vnode,
						asyncMode,
						renderer,
						hooks
					);
				};

				// Async renders resume suspended children later, errors they throw
				// then still belong to this boundary
				const catchAsync = (pending) =>
					resolveRenderResult(pending).catch((err) => {
						if (
							hooks.done ||
							isRecoverable(err) ||
							(err && typeof err.then == 'function')
						) {
							throw err;
						}
						return catchError(err)
							? renderAsyncFallback(renderFallback)
							: EMPTY_STR;
					});

				const suspendedBefore = countSuspended(renderer);
				// While this is on the stack, errors below it skip the streaming
				// renderer's error handling and come here
				const catching = renderer && !asyncMode;
				if (catching) hooks.boundaries = (hooks.boundaries || 0) + 1;
				let result;
				try {
					result = _renderToString(
						rendered,
						context,
						isSvgMode,
						selectValue,
						vnode,
						asyncMode,
						renderer,
						hooks
					);
					if (catching) hooks.boundaries--;
					if (asyncMode && typeof result != 'string') {
						result = catchAsync(result);
					}
					return result;
				} catch (err) {
					if (catching) hooks.boundaries--;
					if (isRecoverable(err)) throw err;
					// A suspension isn't an error for this boundary to handle, a Suspense
					// above handles it or the subtree is retried once it resolves
					if (err && typeof err.then == 'function') {
						if (!asyncMode) throw err;
						return (result = catchAsync(
							retrySuspended(
								err,
								rendered,
								context,
								isSvgMode,
								selectValue,
								vnode,
								renderer,
								hooks
							)
						));
					}

					return (result = catchError(err) ? renderFallback() : EMPTY_STR);
				} finally {
					if (hooks.afterDiff) hooks.afterDiff(vnode);

					if (hooks.unmountHook) {
						unmountOrDefer(
							vnode,
							component,
							result,
							renderer,
							suspendedBefore,
							hooks
						);
					}
				}
			}
		}

		// When a component returns a Fragment node we flatten it in core, so we
		// need to mirror that logic here too
		let isTopLevelFragment =
			rendered != null &&
			rendered.type === Fragment &&
			rendered.key == null &&
			rendered.props.tpl == null;
		rendered = isTopLevelFragment ? rendered.props.children : rendered;

		const recover =
			component &&
			component[CHILD_DID_SUSPEND] &&
			((error) => {
				if (!isRecoverable(error)) throw error;
				const renderFallback = () =>
					hooks.done
						? EMPTY_STR
						: _renderToString(
								props.fallback,
								context,
								isSvgMode,
								selectValue,
								vnode,
								asyncMode,
								renderer,
								hooks
							);
				return wrapWithSuspenseMarkers(
					asyncMode
						? renderAsyncFallback(renderFallback)
						: withSkipEffects(renderFallback),
					true
				);
			});

		const suspendedBefore = countSuspended(renderer);
		let unmounted = false;
		try {
			// Recurse into children before invoking the after-diff hook
			const str = _renderToString(
				rendered,
				context,
				isSvgMode,
				selectValue,
				vnode,
				asyncMode,
				renderer,
				hooks
			);

			if (hooks.afterDiff) hooks.afterDiff(vnode);

			if (hooks.unmountHook) {
				unmounted = true;
				unmountOrDefer(vnode, component, str, renderer, suspendedBefore, hooks);
			}

			if (asyncMode && recover && typeof str != 'string') {
				return resolveRenderResult(str).catch(recover);
			}

			if (vnode._suspended) {
				return wrapWithSuspenseMarkers(str);
			}

			return str;
		} catch (error) {
			// Whatever handles this renders the subtree again with new instances.
			if (hooks.unmounts && !unmounted) deferUnmount(vnode, component, hooks);

			if (isRecoverable(error)) {
				if (!recover) throw error;
				if (!renderer || asyncMode) return recover(error);
			}
			if (
				hooks.boundaries &&
				!isRecoverable(error) &&
				!(error && typeof error.then == 'function')
			) {
				// An error boundary above renders its fallback for this
				throw error;
			}
			if (!asyncMode && renderer && renderer.onError) {
				const onError = (error) => {
					return renderer.onError(error, vnode, (child, parent) => {
						try {
							return withSkipEffects(() =>
								_renderToString(
									child,
									context,
									isSvgMode,
									selectValue,
									parent,
									asyncMode,
									renderer,
									hooks
								)
							);
						} catch (e) {
							return onError(e);
						}
					});
				};
				let res = onError(error);

				if (res !== undefined) return res;

				if (hooks.catchError) hooks.catchError(error, vnode);
				return EMPTY_STR;
			}

			if (!asyncMode) throw error;

			if (!error || typeof error.then != 'function') throw error;

			// The retry renders this subtree from scratch. When it is the body of
			// a Suspense, restart the boundary's useId counter so ids match a
			// client that renders it in one go.
			const owner = type === Fragment && parent[COMPONENT];
			const retry = /**#__NOINLINE__**/ retrySuspended(
				error,
				rendered,
				context,
				isSvgMode,
				selectValue,
				vnode,
				renderer,
				hooks,
				owner && owner[MASK]
			);
			return recover ? resolveRenderResult(retry).catch(recover) : retry;
		}
	}

	// Serialize Element VNodes to HTML
	let s = '<' + type,
		html = EMPTY_STR,
		children;

	for (let name in props) {
		let v = props[name];
		v = isSignal(v) ? v.value : v;

		if (typeof v == 'function' && name !== 'class' && name !== 'className') {
			continue;
		}

		switch (name) {
			case 'children':
				children = v;
				continue;

			// VDOM-specific props
			case 'key':
			case 'ref':
			case '__self':
			case '__source':
				continue;

			// prefer for/class over htmlFor/className
			case 'htmlFor':
				if ('for' in props) continue;
				name = 'for';
				break;
			case 'className':
				if ('class' in props) continue;
				name = 'class';
				break;

			// Form element reflected properties
			case 'defaultChecked':
				name = 'checked';
				break;
			case 'defaultSelected':
				name = 'selected';
				break;

			// Special value attribute handling
			case 'defaultValue':
			case 'value':
				name = 'value';
				switch (type) {
					// <textarea value="a&b"> --> <textarea>a&amp;b</textarea>
					case 'textarea':
						children = v;
						continue;

					// <select value> is serialized as a selected attribute on the matching option child
					case 'select':
						selectValue = v;
						continue;

					// Add a selected attribute to <option> if its value matches the parent <select> value
					case 'option':
						if (selectValue == v && !('selected' in props)) {
							s = s + ' selected';
						}
						break;
				}
				break;

			case 'dangerouslySetInnerHTML':
				html = v && v.__html;
				continue;

			// serialize object styles to a CSS string
			case 'style':
				if (typeof v === 'object') {
					v = styleObjToCss(v);
				}
				break;
			case 'acceptCharset':
				name = 'accept-charset';
				break;
			case 'httpEquiv':
				name = 'http-equiv';
				break;

			default: {
				if (UNSAFE_NAME.test(name) || (name[0] == 'o' && name[1] == 'n')) {
					continue;
				} else if (NAMESPACE_REPLACE_REGEX.test(name)) {
					name = name.replace(NAMESPACE_REPLACE_REGEX, '$1:$2').toLowerCase();
				} else if (
					(name[4] === '-' || HTML_ENUMERATED.has(name)) &&
					v != null
				) {
					// serialize boolean aria-xyz or enumerated attribute values as strings
					v = v + EMPTY_STR;
				} else if (isSvgMode) {
					if (SVG_CAMEL_CASE.test(name)) {
						name =
							name === 'panose1'
								? 'panose-1'
								: name.replace(/([A-Z])/g, '-$1').toLowerCase();
					}
				} else if (HTML_LOWER_CASE.test(name)) {
					name = name.toLowerCase();
				}
			}
		}

		// write this attribute to the buffer
		if (v != null && v !== false) {
			if (v === true || v === EMPTY_STR) {
				s = s + ' ' + name;
			} else {
				s = s + ' ' + name + '="' + encodeEntities(v + EMPTY_STR) + '"';
			}
		}
	}

	if (UNSAFE_NAME.test(type)) {
		// this seems to performs a lot better than throwing
		// return '<!-- -->';
		throw new Error(`${type} is not a valid HTML tag name in ${s}>`);
	}

	if (html) {
		// dangerouslySetInnerHTML defined this node's contents
	} else if (typeof children === 'string') {
		// single text child
		html = encodeEntities(children);
	} else if (children != null && children !== false && children !== true) {
		// recurse into this element VNode's children
		let childSvgMode =
			type === 'svg' || (type !== 'foreignObject' && isSvgMode);
		html = _renderToString(
			children,
			context,
			childSvgMode,
			selectValue,
			vnode,
			asyncMode,
			renderer,
			hooks
		);
	}

	if (hooks.afterDiff) hooks.afterDiff(vnode);

	if (hooks.unmountHook) hooks.unmountHook(vnode);

	// Emit self-closing tag for empty void elements:
	if (!html && SELF_CLOSING.has(type)) {
		return s + '/>';
	}

	const endTag = '</' + type + '>';
	const startTag = s + '>';

	if (isArray(html)) return [startTag, ...html, endTag];
	else if (typeof html != 'string') return [startTag, html, endTag];
	return startTag + html + endTag;
}

const SELF_CLOSING = new Set([
	'area',
	'base',
	'br',
	'col',
	'command',
	'embed',
	'hr',
	'img',
	'input',
	'keygen',
	'link',
	'meta',
	'param',
	'source',
	'track',
	'wbr'
]);

export default renderToString;
export const render = renderToString;
export const renderToStaticMarkup = renderToString;

function isSignal(x) {
	return (
		x !== null &&
		typeof x === 'object' &&
		typeof x.peek === 'function' &&
		'value' in x
	);
}

/** Resolve the mixed result owned by an async Suspense boundary. */
function resolveRenderResult(result) {
	return Promise.resolve(result).then((value) =>
		isArray(value)
			? Promise.all(value.map(resolveRenderResult)).then((parts) =>
					parts.join(EMPTY_STR)
				)
			: value
	);
}

function renderAsyncFallback(render) {
	try {
		return withSkipEffects(render);
	} catch (error) {
		if (!error || typeof error.then != 'function') throw error;
		return Promise.resolve(error).then(() => renderAsyncFallback(render));
	}
}
