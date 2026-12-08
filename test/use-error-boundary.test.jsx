import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { h, options, Component } from 'preact';
import { useErrorBoundary, useState } from 'preact/hooks';
import renderToString, { renderToStringAsync } from '../src/index.js';

describe('useErrorBoundary', () => {
	beforeEach(() => {
		options.errorBoundaries = true;
	});
	afterEach(() => {
		options.errorBoundaries = false;
	});

	function Thrower() {
		throw new Error('boom');
	}

	it('renders the fallback of a hook boundary', () => {
		let cbErr;
		function Boundary({ children }) {
			const [error] = useErrorBoundary((e) => (cbErr = e));
			return error ? <p>caught {error.message}</p> : children;
		}
		expect(
			renderToString(
				<div>
					<Boundary>
						<span>
							<Thrower />
						</span>
					</Boundary>
				</div>
			)
		).to.equal('<div><p>caught boom</p></div>');
		expect(cbErr.message).to.equal('boom');
	});

	it('keeps other hook state across the retry', () => {
		function Boundary({ children }) {
			const [label] = useState('x');
			const [error] = useErrorBoundary();
			return error ? <p>{label}</p> : children;
		}
		expect(
			renderToString(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.equal('<p>x</p>');
	});

	it('renders children normally when nothing throws', () => {
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(
			renderToString(
				<Boundary>
					<b>ok</b>
				</Boundary>
			)
		).to.equal('<b>ok</b>');
	});

	it('nests hook and class boundaries', () => {
		function HookB({ children }) {
			const [error] = useErrorBoundary();
			return error ? <i>hook</i> : children;
		}
		class ClassB extends Component {
			static getDerivedStateFromError() {
				return { e: true };
			}
			render() {
				return this.state.e ? <i>class</i> : this.props.children;
			}
		}
		expect(
			renderToString(
				<ClassB>
					<HookB>
						<Thrower />
					</HookB>
				</ClassB>
			)
		).to.equal('<i>hook</i>');
	});

	it('bubbles when the fallback throws too', () => {
		function Boundary() {
			useErrorBoundary();
			throw new Error('inner');
		}
		function Outer({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>{error.message}</p> : children;
		}
		expect(
			renderToString(
				<Outer>
					<Boundary />
				</Outer>
			)
		).to.equal('<p>inner</p>');
	});

	it('does nothing without options.errorBoundaries', () => {
		options.errorBoundaries = false;
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(() =>
			renderToString(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.throw('boom');
	});

	it('works with renderToStringAsync', async () => {
		function Boundary({ children }) {
			const [error] = useErrorBoundary();
			return error ? <p>caught</p> : children;
		}
		expect(
			await renderToStringAsync(
				<Boundary>
					<Thrower />
				</Boundary>
			)
		).to.equal('<p>caught</p>');
	});
});
