import render from '../src/index.js';
import { version } from 'preact/package.json';
import renderToStringPretty from '../src/pretty.js';
import renderToStringJSX from '../src/jsx.js';
import {
	h,
	Component,
	createContext,
	Fragment,
	options,
	createRef
} from 'preact';
import {
	useState,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useId
} from 'preact/hooks';
import { expect, vi, describe, it } from 'vitest';
import { svgAttributes, htmlAttributes } from './utils.jsx';
import { COMPONENT_DIRTY_BIT } from '../src/lib/util.js';
import { CHILDREN } from '../src/lib/constants.js';

function shallowRender(vnode) {
	const context = {};
	return renderToStringJSX(vnode, context, {
		jsx: false,
		xml: false,
		pretty: '  ',
		shallow: true
	});
}

describe('render', () => {
	describe('Basic JSX', () => {
		it('should render JSX', () => {
			let rendered = render(<div class="foo">bar</div>),
				expected = `<div class="foo">bar</div>`;

			expect(rendered).to.equal(expected);
		});

		describe('whitespace', () => {
			it('should omit whitespace between elements', () => {
				let children = [];
				for (let i = 0; i < 1000; i++) {
					children.push(
						Math.random() > 0.5 ? String(i) : h('x-' + String(i), null, i)
					);
				}
				let rendered = render(
					<div>
						x<a>a</a>
						<b>b</b>c{children}d
					</div>
				);

				expect(rendered).not.to.match(/\s/);
			});

			it('should not indent when attributes contain newlines', () => {
				let rendered = render(
					<div class={`foo\n\tbar\n\tbaz`}>
						<a>a</a>
						<b>b</b>c
					</div>
				);

				expect(rendered).to.equal(
					`<div class="foo\n\tbar\n\tbaz"><a>a</a><b>b</b>c</div>`
				);
			});
		});

		it('should omit falsey attributes', () => {
			let rendered = render(<div a={null} b={undefined} c={false} />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);

			expect(render(<div foo={0} />)).to.equal(`<div foo="0"></div>`);
		});

		it('should omit key attribute', () => {
			let rendered = render(<div key="test" />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit ref attribute', () => {
			let rendered = render(<div ref={createRef()} />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit __source attribute', () => {
			let rendered = render(<div __source="test" />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit __self attribute', () => {
			let rendered = render(<div __self="test" />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize defaultValue props to the value attribute', () => {
			let rendered = render(<div defaultValue="test" />),
				expected = `<div value="test"></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize defaultChecked prop to the checked attribute', () => {
			let rendered = render(<input type="checkbox" defaultChecked />),
				expected = `<input type="checkbox" checked/>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize defaultSelected prop to the selected attribute', () => {
			let rendered = render(<option defaultSelected />),
				expected = `<option selected></option>`;

			expect(rendered).to.equal(expected);
		});

		it('should include boolean aria-* attributes', () => {
			let rendered = render(<div aria-hidden aria-whatever={false} />),
				expected = `<div aria-hidden="true" aria-whatever="false"></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should include boolean draggable attribute', () => {
			let rendered = render(<div draggable />),
				expected = `<div draggable="true"></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should include boolean disabled attribute', () => {
			let rendered = render(<input disabled={false} />),
				expected = `<input/>`;

			expect(rendered).to.equal(expected);
		});

		it('should support false aria-* attributes', () => {
			let rendered = render(<div aria-checked={false} />);
			expect(rendered).to.equal(`<div aria-checked="false"></div>`);
		});

		it('should support false data-* attributes', () => {
			let rendered = render(<div data-checked={false} />);
			expect(rendered).to.equal(`<div data-checked="false"></div>`);
		});

		it('should support spellcheck', () => {
			let rendered = render(<div spellcheck={false} />);
			expect(rendered).to.equal(`<div spellcheck="false"></div>`);

			rendered = render(<div spellcheck />);
			expect(rendered).to.equal(`<div spellcheck="true"></div>`);
		});

		describe('attribute name sanitization', () => {
			it('should omit attributes with invalid names', () => {
				let rendered = render(
					h('div', {
						'<a': '1',
						'a>': '1',
						'foo"bar': '1',
						'"hello"': '1'
					})
				);
				expect(rendered).to.equal(`<div></div>`);
			});

			it('should mitigate attribute name injection', () => {
				let rendered = render(
					h('div', {
						'></div><script>alert("hi")</script>': '',
						'foo onclick': 'javascript:alert()',
						a: 'b'
					})
				);
				expect(rendered).to.equal(`<div a="b"></div>`);
			});

			it('should not render JS in namespaced attributes', () => {
				let rendered = render(
					h(
						'svg',
						null,
						h('image', {
							xlinkHref: '#',
							'xlinkHref onload': 'alert(1)',
							'xlinkHref><script>alert(1)</script><image x': '#',
							'xlink:href onload': 'alert(2)'
						})
					)
				);
				expect(rendered).to.equal(`<svg><image xlink:href="#"></image></svg>`);
			});

			it('should allow emoji attribute names', () => {
				let rendered = render(
					h('div', {
						'a;b': '1',
						'a🧙‍b': '1'
					})
				);
				expect(rendered).to.equal(`<div a;b="1" a🧙‍b="1"></div>`);
			});
		});

		it('should throw for invalid nodeName values', () => {
			expect(() => render(h('div'))).not.to.throw();
			expect(() => render(h('x-💩'))).not.to.throw();
			expect(() => render(h('a b'))).to.throw(/<a b>/);
			// oxlint-disable-next-line no-control-regex
			expect(() => render(h('a\0b'))).to.throw(/<a\0b>/);
			expect(() => render(h('a>'))).to.throw(/<a>>/);
			expect(() => render(h('<'))).to.throw(/<<>/);
			expect(() => render(h('"'))).to.throw(/<">/);
		});

		it('should collapse collapsible attributes', () => {
			let rendered = render(<div class="" style="" foo bar />),
				expected = `<div class style foo bar></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit functions', () => {
			let rendered = render(<div a={() => {}} b={function () {}} />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit on* attributes', () => {
			let rendered = render(<div onclick="foo()" onClick="bar()" />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should encode entities', () => {
			let rendered = render(<div a={'"<>&'}>{'"<>&'}</div>),
				expected = `<div a="&quot;&lt;>&amp;">&quot;&lt;>&amp;</div>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize textarea value', () => {
			let rendered = render(<textarea value="abc" />),
				expected = `<textarea>abc</textarea>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize textarea value with leading/trailing whitespace', () => {
			let rendered = render(<textarea value={`  a\nb  `} />),
				expected = `<textarea>  a\nb  </textarea>`;

			expect(rendered).to.equal(expected);
		});

		it('should escape textarea value', () => {
			let rendered = render(<textarea value={`a&b"c`} />),
				expected = `<textarea>a&amp;b&quot;c</textarea>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit empty textarea value', () => {
			let rendered = render(<textarea value="" />),
				expected = `<textarea></textarea>`;

			expect(rendered).to.equal(expected);
		});

		it('should omit falsey children', () => {
			let rendered = render(
					<div>
						{null}|{undefined}|{false}
					</div>
				),
				expected = `<div>||</div>`;

			expect(rendered).to.equal(expected);
		});

		it('should self-close void elements', () => {
			let rendered = render(
					<div>
						<input type="text" />
						<wbr />
					</div>
				),
				expected = `<div><input type="text"/><wbr/></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should self-close custom void elements', () => {
			let rendered = renderToStringPretty(
					<div>
						<hello-world />
					</div>,
					null,
					{ voidElements: /^hello-world$/ }
				),
				expected = `<div><hello-world /></div>`;

			expect(rendered).to.equal(expected);
		});

		it('does not close void elements with closing tags', () => {
			let rendered = render(<link>http://preactjs.com</link>),
				expected = `<link>http://preactjs.com</link>`;

			expect(rendered).to.equal(expected);
		});

		it('should not self-close void elements if it has dangerouslySetInnerHTML prop', () => {
			let rendered = render(
					<link dangerouslySetInnerHTML={{ __html: '<foo>' }} />
				),
				expected = `<link><foo></link>`;

			expect(rendered).to.equal(expected);
		});

		it('should serialize object styles', () => {
			let rendered = render(<div style={{ color: 'red', border: 'none' }} />),
				expected = `<div style="color:red;border:none;"></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should preserve CSS Custom Properties', () => {
			let rendered = render(<div style={{ '--foo': 1, '--foo-bar': '2' }} />),
				expected = `<div style="--foo:1;--foo-bar:2;"></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should ignore empty object styles', () => {
			let rendered = render(<div style={{}} />),
				expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should ignore empty css value', () => {
			let rendered = render(<div style={{ color: '' }} />);
			let expected = `<div></div>`;

			expect(rendered).to.equal(expected);
		});

		it('should render SVG elements', () => {
			let rendered = render(
				<svg>
					<image xlinkHref="#" />
					<foreignObject>
						<div xlinkHref="#" />
					</foreignObject>
					<g>
						<image xlinkHref="#" />
					</g>
				</svg>
			);

			expect(rendered).to.equal(
				`<svg><image xlink:href="#"></image><foreignObject><div xlink:href="#"></div></foreignObject><g><image xlink:href="#"></image></g></svg>`
			);
		});

		it('should not add extra colon on SVG elements', () => {
			let rendered = render(<svg>{h('image', { 'xlink:href': '#' })}</svg>);

			expect(rendered).to.equal(`<svg><image xlink:href="#"></image></svg>`);
		});
	});

	describe('Functional Components', () => {
		it('should render functional components', () => {
			let Test = vi.fn(({ foo, children }) => <div foo={foo}>{children}</div>);

			let rendered = render(<Test foo="test">content</Test>);

			expect(rendered).to.equal(`<div foo="test">content</div>`);

			expect(Test).toHaveBeenCalledOnce();

			expect(Test).toHaveBeenCalledWith(
				expect.objectContaining({
					foo: 'test',
					children: 'content'
				}),
				expect.objectContaining({})
			);
		});

		it('should render functional components within JSX', () => {
			let Test = vi.fn(({ foo, children }) => <div foo={foo}>{children}</div>);

			let rendered = render(
				<section>
					<Test foo={1}>
						<span>asdf</span>
					</Test>
				</section>
			);

			expect(rendered).to.equal(
				`<section><div foo="1"><span>asdf</span></div></section>`
			);

			expect(Test).toHaveBeenCalledOnce();
			expect(Test).toHaveBeenCalledWith(
				expect.objectContaining({
					foo: 1,
					children: expect.objectContaining({
						type: 'span',
						props: { children: 'asdf' }
					})
				}),
				expect.objectContaining({})
			);
		});
	});

	describe('Classical Components', () => {
		it('should render classical components', () => {
			let constructorSpy = vi.fn();
			class Test extends Component {
				constructor(props, context) {
					super(props, context);
					constructorSpy(props, context);
				}

				render({ foo, children }) {
					return <div foo={foo}>{children}</div>;
				}
			}
			vi.spyOn(Test.prototype, 'render');

			let rendered = render(<Test foo="test">content</Test>);

			const PROPS = {
				foo: 'test',
				children: 'content'
			};

			expect(rendered).to.equal(`<div foo="test">content</div>`);

			expect(constructorSpy).toHaveBeenCalledOnce();
			expect(constructorSpy).toHaveBeenCalledWith(
				expect.objectContaining(PROPS),
				expect.objectContaining({})
			);

			expect(Test.prototype.render).toHaveBeenCalledOnce();
			expect(Test.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining(PROPS),
				expect.objectContaining({}),
				expect.objectContaining({}) // empty context
			);
		});

		it('should render classical components within JSX', () => {
			let constructorSpy = vi.fn();
			class Test extends Component {
				constructor(props) {
					super(props);
					constructorSpy();
				}

				render({ foo, children }) {
					return <div foo={foo}>{children}</div>;
				}
			}

			vi.spyOn(Test.prototype, 'render');

			let rendered = render(
				<section>
					<Test foo={1}>
						<span>asdf</span>
					</Test>
				</section>
			);

			expect(rendered).to.equal(
				`<section><div foo="1"><span>asdf</span></div></section>`
			);

			expect(constructorSpy).toHaveBeenCalledOnce();

			expect(Test.prototype.render).toHaveBeenCalledOnce();

			expect(Test.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining({
					foo: 1,
					children: expect.objectContaining({
						type: 'span',
						props: { children: 'asdf' }
					})
				}),
				expect.objectContaining({}),
				expect.objectContaining({})
			);
		});

		it('should initialize state as an empty object', () => {
			const fn = vi.fn();
			class Test extends Component {
				render(state) {
					fn(this.state, state);
					return <div />;
				}
			}

			render(<Test />);
			expect(fn).toHaveBeenCalledOnce();
			expect(fn).toHaveBeenCalledWith(
				expect.objectContaining({}),
				expect.objectContaining({})
			);
		});

		it('should invoke getDerivedStateFromProps', () => {
			class Test extends Component {
				static getDerivedStateFromProps() {
					return { foo: 'bar' };
				}
				render(props, state) {
					return <div {...props} {...state} />;
				}
			}
			vi.spyOn(Test.prototype.constructor, 'getDerivedStateFromProps');
			vi.spyOn(Test.prototype, 'render');

			const result = render(<Test />);

			expect(
				Test.prototype.constructor.getDerivedStateFromProps
			).toHaveBeenCalledOnce();
			expect(
				Test.prototype.constructor.getDerivedStateFromProps
			).toHaveBeenCalledBefore(Test.prototype.render);

			expect(result).to.equal('<div foo="bar"></div>');
		});

		it('should invoke componentWillMount', () => {
			class Test extends Component {
				componentWillMount() {}
				render(props) {
					return <div {...props} />;
				}
			}
			vi.spyOn(Test.prototype, 'componentWillMount');
			vi.spyOn(Test.prototype, 'render');

			render(<Test />);

			expect(Test.prototype.componentWillMount).toHaveBeenCalledOnce();
			expect(Test.prototype.componentWillMount).toHaveBeenCalledBefore(
				Test.prototype.render
			);
		});

		it('should be able to call setState in componentWillMount', () => {
			class Test extends Component {
				constructor(props) {
					super(props);
					this.state = { updated: false };
				}
				componentWillMount() {
					this.setState({ updated: true });
				}
				render() {
					return <p>{this.state.updated.toString()}</p>;
				}
			}

			expect(render(<Test />)).to.equal('<p>true</p>');
		});

		it('should invoke getDerivedStateFromProps rather than componentWillMount', () => {
			class Test extends Component {
				static getDerivedStateFromProps() {}
				componentWillMount() {}
				render(props) {
					return <div {...props} />;
				}
			}
			vi.spyOn(Test.prototype.constructor, 'getDerivedStateFromProps');
			vi.spyOn(Test.prototype, 'componentWillMount');
			vi.spyOn(Test.prototype, 'render');

			render(<Test />);

			expect(
				Test.prototype.constructor.getDerivedStateFromProps
			).toHaveBeenCalledOnce();

			expect(
				Test.prototype.constructor.getDerivedStateFromProps
			).toHaveBeenCalledBefore(Test.prototype.render);
			expect(Test.prototype.componentWillMount).not.toHaveBeenCalled();
		});

		it('should pass context to grandchildren', () => {
			const CONTEXT = { a: 'a' };
			const PROPS = { b: 'b' };

			class Outer extends Component {
				getChildContext() {
					return CONTEXT;
				}
				render(props) {
					return (
						<div>
							<Inner {...props} />
						</div>
					);
				}
			}
			vi.spyOn(Outer.prototype, 'getChildContext');

			class Inner extends Component {
				render(props, state, context) {
					return <div>{context && context.a}</div>;
				}
			}
			vi.spyOn(Inner.prototype, 'render');

			render(<Outer />);

			expect(Outer.prototype.getChildContext).toHaveBeenCalledOnce();
			expect(Inner.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining({}),
				expect.objectContaining({}),
				CONTEXT
			);

			CONTEXT.foo = 'bar';
			render(<Outer {...PROPS} />);

			expect(Outer.prototype.getChildContext).toHaveBeenCalledTimes(2);
			expect(Inner.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining(PROPS),
				expect.objectContaining({}),
				CONTEXT
			);
		});

		it('should pass context to direct children', () => {
			const CONTEXT = { a: 'a' };
			const PROPS = { b: 'b' };

			class Outer extends Component {
				getChildContext() {
					return CONTEXT;
				}
				render(props) {
					return <Inner {...props} />;
				}
			}
			vi.spyOn(Outer.prototype, 'getChildContext');

			class Inner extends Component {
				render(props, state, context) {
					return <div>{context && context.a}</div>;
				}
			}
			vi.spyOn(Inner.prototype, 'render');

			render(<Outer />);

			expect(Outer.prototype.getChildContext).toHaveBeenCalledOnce();
			expect(Inner.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining({}),
				expect.objectContaining({}),
				CONTEXT
			);

			CONTEXT.foo = 'bar';
			render(<Outer {...PROPS} />);

			expect(Outer.prototype.getChildContext).toHaveBeenCalledTimes(2);
			expect(Inner.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining(PROPS),
				expect.objectContaining({}),
				CONTEXT
			);

			// make sure render() could make use of context.a
			expect(Inner.prototype.render).toHaveReturned(
				expect.objectContaining({ props: { children: 'a' } })
			);
		});

		it('should preserve existing context properties when creating child contexts', () => {
			let outerContext = { outer: true },
				innerContext = { inner: true };
			class Outer extends Component {
				getChildContext() {
					return { outerContext };
				}
				render() {
					return (
						<div>
							<Inner />
						</div>
					);
				}
			}

			class Inner extends Component {
				getChildContext() {
					return { innerContext };
				}
				render() {
					return <InnerMost />;
				}
			}

			class InnerMost extends Component {
				render() {
					return <strong>test</strong>;
				}
			}

			vi.spyOn(Inner.prototype, 'render');
			vi.spyOn(InnerMost.prototype, 'render');

			render(<Outer />);

			expect(Inner.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining({}),
				expect.objectContaining({}),
				{ outerContext }
			);
			expect(InnerMost.prototype.render).toHaveBeenCalledWith(
				expect.objectContaining({}),
				expect.objectContaining({}),
				{ outerContext, innerContext }
			);
		});
	});

	describe('High-order components', () => {
		class Outer extends Component {
			render({ children, ...props }) {
				return (
					<Inner {...props} a="b">
						child <span>{children}</span>
					</Inner>
				);
			}
		}

		class Inner extends Component {
			render({ children, ...props }) {
				return (
					<div id="inner" {...props} b="c" c="d">
						{children}
					</div>
				);
			}
		}

		it('should resolve+render high order components', () => {
			let rendered = render(
				<Outer a="a" b="b" p={1}>
					foo
				</Outer>
			);
			expect(rendered).to.equal(
				'<div id="inner" a="b" b="c" p="1" c="d">child <span>foo</span></div>'
			);
		});

		it('should render child inline when shallow=true', () => {
			let rendered = shallowRender(
				<Outer a="a" b="b" p={1}>
					foo
				</Outer>
			);
			expect(rendered).to.equal(
				`<Inner a="b" b="b" p="1">\n  child \n  <span>foo</span>\n</Inner>`
			);
		});

		it('should render nested high order components when shallowHighOrder=false', () => {
			// using functions for meaningful generation of displayName
			function Outer() {
				return <Middle />;
			}
			function Middle() {
				return (
					<div>
						<Inner2 />
					</div>
				);
			}
			function Inner2() {
				return 'hi';
			}

			let rendered = render(<Outer />);
			expect(rendered).to.equal('<div>hi</div>');

			rendered = renderToStringPretty(<Outer />, null, { shallow: true });
			expect(rendered, '{shallow:true}').to.equal('<Middle></Middle>');

			rendered = renderToStringPretty(<Outer />, null, {
				shallow: true,
				shallowHighOrder: false
			});
			expect(rendered, '{shallow:true,shallowHighOrder:false}').toEqual(
				'<div><Inner2></Inner2></div>',
				'but it should never render nested grandchild components'
			);
		});
	});

	describe('dangerouslySetInnerHTML', () => {
		it('should support dangerouslySetInnerHTML', () => {
			// some invalid HTML to make sure we're being flakey:
			let html = '<a href="foo">asdf</a> some text <ul><li>foo<li>bar</ul>';
			let rendered = render(
				<div id="f" dangerouslySetInnerHTML={{ __html: html }} />
			);
			expect(rendered).to.equal(`<div id="f">${html}</div>`);
		});

		it('should accept undefined dangerouslySetInnerHTML', () => {
			const Test = () => (
				<Fragment>
					<div>hi</div>
					<div dangerouslySetInnerHTML={undefined} />
				</Fragment>
			);
			expect(render(<Test />)).to.equal('<div>hi</div><div></div>');
		});

		it('should accept null __html', () => {
			const Test = () => (
				<Fragment>
					<div>hi</div>
					<div dangerouslySetInnerHTML={{ __html: null }} />
				</Fragment>
			);
			expect(render(<Test />)).to.equal('<div>hi</div><div></div>');
		});

		it('should override children', () => {
			let rendered = render(
				<div dangerouslySetInnerHTML={{ __html: 'foo' }}>
					<b>bar</b>
				</div>
			);
			expect(rendered).to.equal('<div>foo</div>');
		});
	});

	describe('className / class massaging', () => {
		it('should render class using className', () => {
			let rendered = render(<div className="foo bar" />);
			expect(rendered).to.equal('<div class="foo bar"></div>');
		});

		it('should render class using class', () => {
			let rendered = render(<div class="foo bar" />);
			expect(rendered).to.equal('<div class="foo bar"></div>');
		});

		it('should prefer class over className', () => {
			let rendered = render(<div class="foo" className="foo bar" />);
			expect(rendered).to.equal('<div class="foo"></div>');
		});
	});

	describe('htmlFor / for massaging', () => {
		it('should render for using htmlFor', () => {
			let rendered = render(<label htmlFor="foo" />);
			expect(rendered).to.equal('<label for="foo"></label>');
		});

		it('should render for using for', () => {
			let rendered = render(<label for="foo" />);
			expect(rendered).to.equal('<label for="foo"></label>');
		});

		it('should prefer for over htmlFor', () => {
			let rendered = render(<label for="foo" htmlFor="bar" />);
			expect(rendered).to.equal('<label for="foo"></label>');
		});
	});

	describe('sortAttributes', () => {
		it('should leave attributes unsorted by default', () => {
			let rendered = render(<div b1="b1" c="c" a="a" b="b" />);
			expect(rendered).to.equal('<div b1="b1" c="c" a="a" b="b"></div>');
		});

		it('should sort attributes lexicographically if enabled', () => {
			let rendered = renderToStringPretty(
				<div b1="b1" c="c" a="a" b="b" />,
				null,
				{
					sortAttributes: true
				}
			);
			expect(rendered).to.equal('<div a="a" b="b" b1="b1" c="c"></div>');
		});
	});

	describe('xml:true', () => {
		let renderXml = (jsx) => renderToStringPretty(jsx, null, { xml: true });

		it('should render end-tags', () => {
			expect(renderXml(<div />)).to.equal(`<div />`);
			expect(renderXml(<a />)).to.equal(`<a />`);
			expect(renderXml(<a>b</a>)).to.equal(`<a>b</a>`);
		});

		it('should not self-close if it has dangerouslySetInnerHTML prop', () => {
			expect(
				renderXml(<a dangerouslySetInnerHTML={{ __html: 'b' }} />)
			).to.equal(`<a>b</a>`);
			expect(
				renderXml(<a dangerouslySetInnerHTML={{ __html: '<b />' }} />)
			).to.equal(`<a><b /></a>`);
		});

		it('should render boolean attributes with named values', () => {
			expect(renderXml(<div foo bar />)).to.equal(
				`<div foo="foo" bar="bar" />`
			);
		});

		it('should exclude falsey attributes', () => {
			expect(renderXml(<div foo={false} bar={0} />)).to.equal(
				`<div bar="0" />`
			);
		});
	});

	describe('state locking', () => {
		it('should set __d (_dirty) to true', () => {
			let inst;
			class Foo extends Component {
				constructor(props, context) {
					super(props, context);
					inst = this;
				}
				render() {
					return <div />;
				}
			}

			expect(render(<Foo />)).to.equal('<div></div>');

			if (inst.__g) {
				expect(!!(inst.__g & COMPONENT_DIRTY_BIT)).to.be.true;
			} else {
				expect(inst).to.have.property('__d', true);
			}
		});

		it('should prevent re-rendering', () => {
			const Bar = vi.fn(() => <div />);

			let count = 0;

			class Foo extends Component {
				componentDidMount() {
					this.forceUpdate();
				}
				render() {
					return <Bar count={++count} />;
				}
			}

			expect(render(<Foo />)).to.equal('<div></div>');

			expect(Bar).toHaveBeenCalledWith({ count: 1 }, expect.anything());
			expect(Bar).toHaveBeenCalledOnce();
		});
	});

	describe('Fragments', () => {
		it('should skip Fragment node', () => {
			let html = render(
				<div>
					<Fragment>foo</Fragment>
				</div>
			);
			expect(html).to.equal('<div>foo</div>');
		});

		it('should skip Fragment node with multiple children', () => {
			let html = render(
				<div>
					<Fragment>
						foo
						<span>bar</span>
					</Fragment>
				</div>
			);
			expect(html).to.equal('<div>foo<span>bar</span></div>');
		});

		it('should skip Fragment node with multiple children #2', () => {
			let html = render(
				<div>
					<Fragment>
						<div>foo</div>
						<div>bar</div>
					</Fragment>
				</div>
			);
			expect(html).to.equal('<div><div>foo</div><div>bar</div></div>');
		});

		it('should indent Fragment children when pretty printing', () => {
			let html = renderToStringPretty(
				<div>
					<Fragment>
						<div>foo</div>
						<div>bar</div>
						<div>
							<div>baz</div>
							<div>quux</div>
						</div>
					</Fragment>
				</div>,
				undefined,
				{ pretty: true }
			);
			expect(html).to.equal(
				'<div>\n\t<div>foo</div>\n\t<div>bar</div>\n\t<div>\n\t\t<div>baz</div>\n\t\t<div>quux</div>\n\t</div>\n</div>'
			);
		});

		it('should skip Fragment even if it has props', () => {
			let html = render(
				<div>
					<Fragment key="2">foo</Fragment>
				</div>
			);
			expect(html).to.equal('<div>foo</div>');
		});

		it('should skip sibling Fragments', () => {
			let html = render(
				<div>
					<Fragment>foo</Fragment>
					<Fragment>bar</Fragment>
				</div>
			);
			expect(html).to.equal('<div>foobar</div>');
		});

		it('should skip nested Fragments', () => {
			let html = render(
				<div>
					<Fragment>
						<Fragment>foo</Fragment>
					</Fragment>
				</div>
			);
			expect(html).to.equal('<div>foo</div>');
		});
	});

	describe('hooks', () => {
		it('should not crash with hooks', () => {
			function Foo() {
				let [v, setter] = useState(0);
				return <button onClick={() => setter(++v)}>count: {v}</button>;
			}

			expect(function () {
				render(<Foo />);
			}).to.not.throw();
		});

		it('should not crash with effectful hooks', () => {
			function Foo() {
				useEffect(() => {
					// Nothing
				}, []);

				useLayoutEffect(() => {
					// Nothing
				}, []);

				return <div />;
			}

			expect(function () {
				render(<Foo />);
			}).to.not.throw();
		});

		it('should work with useContext and default value', () => {
			let Ctx = createContext('foo');
			function Foo() {
				let v = useContext(Ctx);
				return <div>{v}</div>;
			}

			let res = render(<Foo />);

			expect(res).to.equal('<div>foo</div>');
		});

		it('should work with useContext + custom value', () => {
			let Ctx = createContext('foo');
			function Foo() {
				let v = useContext(Ctx);
				return <div>{v}</div>;
			}

			let res = render(
				<Ctx.Provider value="bar">
					<Foo />
				</Ctx.Provider>
			);

			expect(res).to.equal('<div>bar</div>');
		});

		it('should work with useContext + custom value with multiple children', () => {
			let Ctx = createContext('foo');
			function Foo() {
				let v = useContext(Ctx);
				return <div>{v}</div>;
			}

			let res = render(
				<Ctx.Provider value="bar">
					<Foo />
					<Foo />
				</Ctx.Provider>
			);

			expect(res).to.equal('<div>bar</div><div>bar</div>');
		});

		it('should work with useState', () => {
			let renders = 0;

			function Foo() {
				renders++;
				let [v] = useState(0);
				return <div>{v}</div>;
			}

			expect(render(<Foo />)).to.equal('<div>0</div>');
			expect(renders).to.equal(1);
		});

		it('should re-render when useState setter is called during rendering', () => {
			let renders = 0;

			function Foo() {
				renders++;
				let [v, setV] = useState(0);
				useMemo(() => {
					setV(1);
				}, []);
				return <div>{v}</div>;
			}

			expect(render(<Foo />)).to.equal('<div>1</div>');
			expect(renders).to.equal(2);
		});

		it('should re-render up to 25 times to allow useState settling', () => {
			let renders = 0;

			function Foo() {
				renders++;
				let [v, setV] = useState(0);
				if (v < 30) {
					setV(v + 1);
				}
				return <div>{v}</div>;
			}

			expect(render(<Foo />)).to.equal('<div>24</div>');
			expect(renders).to.equal(25);
		});

		it('should not trigger useEffect callbacks', () => {
			let called = false;
			function Foo() {
				useEffect(() => (called = true));
				return <div />;
			}

			render(<Foo />);
			expect(called).to.equal(false);
		});
	});

	it('should invoke option hooks', () => {
		const calls = [];
		// _diff
		const oldDiff = options.__b;
		options.__b = (...args) => {
			calls.push(['_diff', args]);
			if (oldDiff) oldDiff(...args);
		};
		// _render
		const oldRender = options.__r;
		options.__r = (...args) => {
			calls.push(['_render', args]);
			if (oldRender) oldRender(...args);
		};
		const oldDiffed = options.diffed;
		options.diffed = (...args) => {
			calls.push(['diffed', args]);
			if (oldDiffed) oldDiffed(...args);
		};
		// _commit
		const oldCommit = options.__c;
		options.__c = (...args) => {
			calls.push(['_commit', args]);
			if (oldCommit) oldCommit(...args);
		};

		const outer = <Outer />;
		const inner = <Inner />;
		const div = <div />;

		function Outer() {
			return inner;
		}

		function Inner() {
			return div;
		}

		render(outer);

		expect(calls).to.deep.equal([
			['_diff', [outer]], // before diff
			['_render', [outer]], // render attempt

			['_diff', [inner]], // before diff
			['_render', [inner]], // render attempt

			// innermost <div>
			['_diff', [div]], // before diff
			['diffed', [div]], // after diff

			['diffed', [inner]], // after diff
			['diffed', [outer]], // after diff

			['_commit', [outer, []]] // commit root
		]);

		expect(calls.length).to.equal(9);

		options.__b = oldDiff;
		options.__r = oldRender;
	});

	it('should render select value on option', () => {
		let res = render(
			<select value="B">
				<option value="A">A</option>
				<option value="B">B</option>
			</select>
		);
		expect(res).to.equal(
			'<select><option value="A">A</option><option selected value="B">B</option></select>'
		);
	});

	it('should not add a selected attribute if one already exists', () => {
		let res = render(
			<select value="B">
				<option value="A">A</option>
				<option selected value="B">
					B
				</option>
			</select>
		);
		expect(res).to.equal(
			'<select><option value="A">A</option><option selected value="B">B</option></select>'
		);
	});

	it('should render select value on option with a Fragment', () => {
		let res = render(
			<select value="B">
				<Fragment>
					<option value="A">A</option>
					<option value="B">B</option>
				</Fragment>
			</select>
		);
		expect(res).to.equal(
			'<select><option value="A">A</option><option selected value="B">B</option></select>'
		);
	});

	it('should render select value on option through a component', () => {
		function Foo() {
			return (
				<optgroup label="foo">
					<option value="A">A</option>
					<option value="B">B</option>
				</optgroup>
			);
		}
		let res = render(
			<select value="B">
				<Foo />
			</select>
		);
		expect(res).to.equal(
			'<select><optgroup label="foo"><option value="A">A</option><option selected value="B">B</option></optgroup></select>'
		);
	});

	it('should render select value with loose equality', () => {
		let res = render(
			<select value={2}>
				<option value="2">2</option>
			</select>
		);
		expect(res).to.equal(
			'<select><option selected value="2">2</option></select>'
		);
	});

	it('should prevent JSON injection', () => {
		expect(render(<div>{{ hello: 'world' }}</div>)).to.equal('<div></div>');
	});

	it('should not render function children', () => {
		expect(render(<div>{() => {}}</div>)).to.equal('<div></div>');
	});

	describe('HTML Comments', () => {
		it('should render HTML comments via Fragments', () => {
			expect(render(<Fragment UNSTABLE_comment="foo" />)).to.equal(
				'<!--foo-->'
			);
		});

		it('should ignore children with comment prop', () => {
			expect(
				render(
					<Fragment UNSTABLE_comment="foo">
						<p>foo</p>
					</Fragment>
				)
			).to.equal('<!--foo-->');
		});
	});

	describe('vnode masks (useId)', () => {
		it('should skip component top level Fragment child', () => {
			const Wrapper = ({ children }) => <Fragment>{children}</Fragment>;

			function Foo() {
				const id = useId();
				return <p>{id}</p>;
			}

			function App() {
				const id = useId();
				return (
					<div>
						<p>{id}</p>
						<Wrapper>
							<Foo />
						</Wrapper>
					</div>
				);
			}

			expect(render(<App />)).to.equal('<div><p>P0-0</p><p>P0-1</p></div>');
		});

		it('should invoke options._root for root renders', () => {
			const oldRoot = options.__;
			let args;

			function App() {
				const id = useId();
				return <p>{id}</p>;
			}

			const vnode = <App />;
			options.__ = (rootVNode, parentDom) => {
				args = [rootVNode, parentDom];
			};

			try {
				expect(render(vnode)).to.equal('<p>P0-0</p>');
				expect(args[0]).to.equal(vnode);
				expect(args[1][CHILDREN][CHILDREN][0]).to.equal(vnode);
				expect(args[1]).to.have.property('nodeType', 1);
			} finally {
				options.__ = oldRoot;
			}
		});

		it('should start ids with the identifierPrefix', () => {
			const Ids = () => (
				<div>
					<p>{useId()}</p>
					<p>{useId()}</p>
				</div>
			);

			// Preact 10's useId puts its own `P` in front
			const p = version.startsWith('10.') ? 'P' : '';
			expect(render(<Ids />, {}, { identifierPrefix: 'a-' })).to.equal(
				`<div><p>${p}a-P0-0</p><p>${p}a-P0-1</p></div>`
			);
			expect(render(<Ids />, {}, { identifierPrefix: 'b-' })).to.equal(
				`<div><p>${p}b-P0-0</p><p>${p}b-P0-1</p></div>`
			);
		});
	});

	describe('Error Handling', () => {
		function Thrower() {
			throw new Error('fail');
		}

		function renderWithError(vnode) {
			options.errorBoundaries = true;
			try {
				return render(vnode);
			} finally {
				options.errorBoundaries = false;
			}
		}

		describe('componentDidCatch', () => {
			it('should disable componentDidCatch by default', () => {
				class ErrorBoundary extends Component {
					constructor(props) {
						super(props);
						this.state = { error: null };
					}
					componentDidCatch(error) {
						this.setState({ error });
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				expect(() => render(<ErrorBoundary />)).to.throw('fail');
			});

			it('should invoke componentDidCatch', () => {
				let args = null;
				class ErrorBoundary extends Component {
					constructor(props) {
						super(props);
						this.state = { error: null };
					}
					componentDidCatch(error, info) {
						args = { error: error.message, info };
						this.setState({ error });
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				let res = renderWithError(<ErrorBoundary />);
				expect(res).to.equal('<p>fail</p>');
				expect(args).to.deep.equal({ error: 'fail', info: {} });
			});

			it("should not invoke parent's componentDidCatch", () => {
				class ErrorBoundary extends Component {
					constructor(props) {
						super(props);
						this.state = { error: null };
					}
					componentDidCatch(error) {
						this.setState({ error });
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				let called = false;
				class App extends Component {
					componentDidCatch() {
						called = true;
					}
					render() {
						return <ErrorBoundary />;
					}
				}

				renderWithError(<App />);
				expect(called).to.equal(false, "Parent's componentDidCatch was called");
			});

			it('should invoke componentDidCatch if child throws in gDSFP', () => {
				let throwerCatchCalled = false;

				class Thrower extends Component {
					static getDerivedStateFromProps() {
						throw new Error('fail');
					}

					componentDidCatch() {
						throwerCatchCalled = true;
					}

					render() {
						return <p>it doesn't work</p>;
					}
				}

				let args = null;
				class ErrorBoundary extends Component {
					constructor(props) {
						super(props);
						this.state = { error: null };
					}
					componentDidCatch(error, info) {
						args = { error: error.message, info };
						this.setState({ error });
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				let res = renderWithError(<ErrorBoundary />);
				expect(res).to.equal('<p>fail</p>');
				expect(args).to.deep.equal({ error: 'fail', info: {} });

				expect(throwerCatchCalled).to.equal(
					false,
					"Thrower's componentDidCatch should not be called"
				);
			});

			it('should invoke componentWillUpdate on state render', () => {
				let calledWillUpdate = false;

				class ErrorBoundary extends Component {
					constructor(props) {
						super(props);
						this.state = { error: null };
					}
					componentWillUpdate() {
						calledWillUpdate = true;
					}
					componentDidCatch(error) {
						this.setState({ error });
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				let res = renderWithError(<ErrorBoundary />);
				expect(res).to.equal('<p>fail</p>');
				expect(calledWillUpdate).to.equal(
					true,
					'Did not call componentWillUpdate'
				);
			});
		});

		describe('getDerivedStateFromError', () => {
			it('should disable gDSFE by default', () => {
				class ErrorBoundary extends Component {
					static getDerivedStateFromError(error) {
						return { error };
					}

					render() {
						return this.state.error ? (
							<p>{this.state.error.message}</p>
						) : (
							<Thrower />
						);
					}
				}

				expect(() => render(<ErrorBoundary />)).to.throw('fail');
			});

			it('should be invoked', () => {
				let calls = [];
				let cDCState = null;
				let renderState = null;
				class ErrorBoundary extends Component {
					static getDerivedStateFromError(error) {
						calls.push(['gDSFE', error.message]);
						return { foo: 1 };
					}

					componentDidCatch(error) {
						calls.push(['cDC', error.message]);
						cDCState = this.state;
						this.setState({ bar: 2 });
					}

					render() {
						renderState = this.state;
						return this.state.foo ? <p>it works</p> : <Thrower />;
					}
				}

				let res = renderWithError(<ErrorBoundary />);
				expect(res).to.equal('<p>it works</p>');
				expect(calls).to.deep.equal([
					['gDSFE', 'fail'],
					['cDC', 'fail']
				]);
				expect(cDCState).to.deep.equal({});
				expect(renderState).to.deep.equal({
					foo: 1,
					bar: 2
				});
			});

			it('should work without componentDidCatch', () => {
				class ErrorBoundary extends Component {
					static getDerivedStateFromError(error) {
						return { error: error.message };
					}

					render() {
						return this.state.error ? <p>{this.state.error}</p> : <Thrower />;
					}
				}

				let res = renderWithError(<ErrorBoundary />);
				expect(res).to.equal('<p>fail</p>');
			});
		});
	});

	describe('Attribute casing', () => {
		it('should have correct SVG casing', () => {
			for (let name in svgAttributes) {
				let value = svgAttributes[name];

				let rendered = render(
					<svg>
						<path {...{ [name]: 'foo' }} />
					</svg>
				);
				expect(rendered).to.equal(`<svg><path ${value}="foo"></path></svg>`);
			}
		});

		it('should replace namespaces', () => {
			let rendered = render(
				<svg
					xmlns="http://www.w3.org/2000/svg"
					xmlnsXlink="http://www.w3.org/1999/xlink"
				>
					<script xlinkHref="cool-script.js" />
				</svg>
			);

			expect(rendered).to.equal(
				'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><script xlink:href="cool-script.js"></script></svg>'
			);
		});

		it('should have correct HTML casing', () => {
			for (let name in htmlAttributes) {
				let value = htmlAttributes[name];

				if (name === 'checked') {
					let rendered = render(<input type="checkbox" checked />);
					expect(rendered).to.equal(`<input type="checkbox" checked/>`);
					continue;
				} else {
					let rendered = render(<div {...{ [name]: 'foo' }} />);
					expect(rendered).to.equal(`<div ${value}="foo"></div>`);
				}
			}
		});

		// https://github.com/preactjs/preact-render-to-string/issues/390
		// The DOM API casts any value to a string here.
		it('should cast "className" and "class" value to string', () => {
			const proxy = new Proxy(() => {}, {
				get() {
					return () => 'foo';
				}
			});
			let rendered = render(<div className={proxy} />);
			expect(rendered).to.equal(`<div class="foo"></div>`);
		});
	});

	describe('precompiled JSX', () => {
		it('should render template', () => {
			let vnode = <Fragment tpl={['<div>foo</div>']} exprs={[]} />;
			let rendered = render(vnode);
			expect(rendered).to.equal('<div>foo</div>');
		});

		it('should render template with attribute expressions', () => {
			let vnode = (
				<Fragment tpl={['<div ', '>foo</div>']} exprs={['class="foo"']} />
			);
			let rendered = render(vnode);
			expect(rendered).to.equal('<div class="foo">foo</div>');
		});

		it('should render template with child expressions', () => {
			let vnode = (
				<Fragment tpl={['<div>foo', '</div>']} exprs={[<span>bar</span>]} />
			);
			let rendered = render(vnode);
			expect(rendered).to.equal('<div>foo<span>bar</span></div>');
		});

		it('should render mapped children', () => {
			let vnode = (
				<Fragment
					tpl={['<div>foo', '', '</div>']}
					exprs={[<span>bar</span>, [<p>foo</p>, <p>bar</p>]]}
				/>
			);
			let rendered = render(vnode);
			expect(rendered).to.equal(
				'<div>foo<span>bar</span><p>foo</p><p>bar</p></div>'
			);
		});

		it('should bypass top level fragment detection', () => {
			function Foo(props) {
				return props.children;
			}
			let vnode = (
				<Foo>
					<Fragment tpl={['<div>foo', '</div>']} exprs={[<span>bar</span>]} />
				</Foo>
			);
			let rendered = render(vnode);
			expect(rendered).to.equal('<div>foo<span>bar</span></div>');
		});
	});
});
