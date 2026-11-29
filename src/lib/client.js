import { encodeEntities } from './util.js';

/* eslint-disable no-var, key-spacing, object-curly-spacing, prefer-arrow-callback, semi, keyword-spacing */

// // Inlined as written: no optional chaining or logical assignment
// ((d) => {
// 	let s,
// 		e,
// 		// markers by their data
// 		markers = new Map(),
// 		// one iterator over the document's comments, resumed on each call
// 		comments = d.createNodeIterator(d, 128),
// 		// index the comments that the iterator or walker `w` yields, until `end`
// 		scan = (w, end, n) => {
// 			while ((n = w.nextNode()) && n != end) {
// 				markers.set(n.data, n);
// 			}
// 		};
// 	// each chunk is <template for="id">..</template><script data-p="id">$PRS()</script>:
// 	// the same script text everywhere, so one CSP hash covers it. Native DPU
// 	// streams the template into the range, otherwise $PRS patches it. data-x
// 	// without a template hands the range to the client.
// 	window.$PRS = (c = d.currentScript, id = c.dataset.p) => {
// 		// by its id: something else (a browser extension) may have put a node
// 		// between the template and this script
// 		let t = d.querySelector('template[for="' + id + '"]'),
// 			n;
// 		// index the markers parsed since the last call
// 		scan(comments);
// 		s = markers.get("$s?" + id);
// 		// find the closer by id: the streamed content can hold unclosed ranges
// 		e = markers.get("/$s?" + id);
// 		// skip a range that is out of the document (the closer must be a sibling)
// 		for (n = e && s; n && n != e; n = n.nextSibling);
// 		if (n) {
// 			if (s.data == "$s?" + id) {
// 				n = s.nextSibling;
// 				// "$s!" when the server asks for it (data-x), or when the template
// 				// was lost and the range still opens with <?start>
// 				if ("x" in c.dataset || (!t && (n.nodeType == 7 || /^[?]start/.test(n.data)))) {
// 					s.data = "$s!";
// 				} else {
// 					// a template that is still there was not patched in by the browser
// 					if (t) {
// 						while ((n = s.nextSibling) != e) {
// 							n.remove();
// 						}
// 						e.before(t.content);
// 					}
// 					// svg and math content comes wrapped in an element of its namespace
// 					// (data-s), so the parser gave it the right one
// 					if ("s" in c.dataset) {
// 						(n = s.nextElementSibling).replaceWith(...n.childNodes);
// 					}
// 					// index the nested markers that arrived with the content (a TreeWalker
// 					// isn't tracked by the document like a NodeIterator)
// 					n = d.createTreeWalker(d, 128);
// 					n.currentNode = s;
// 					scan(n, e);
// 					// "$s=": the content is all there, hydration can take it
// 					s.data = "$s=";
// 				}
// 				// a boundary that is waiting to hydrate this range left a callback
// 				if (s.__w) {
// 					s.__w();
// 				}
// 			}
// 		}
// 		// drop the template even when there was nothing to patch
// 		if (t) {
// 			t.remove();
// 		}
// 		c.remove();
// 	};
// })(document);

// To modify the INIT_SCRIPT, uncomment the above code, modify it, and minify it
// (`esbuild --minify --target=es2017` or https://try.terser.org/).
const INIT_SCRIPT = `(r=>{let t,i,o=new Map,f=r.createNodeIterator(r,128),l=(n,s,a)=>{for(;(a=n.nextNode())&&a!=s;)o.set(a.data,a)};window.$PRS=(n=r.currentScript,s=n.dataset.p)=>{let a=r.querySelector('template[for="'+s+'"]'),e;for(l(f),t=o.get("$s?"+s),i=o.get("/$s?"+s),e=i&&t;e&&e!=i;e=e.nextSibling);if(e&&t.data=="$s?"+s){if(e=t.nextSibling,"x"in n.dataset||!a&&(e.nodeType==7||/^[?]start/.test(e.data)))t.data="$s!";else{if(a){for(;(e=t.nextSibling)!=i;)e.remove();i.before(a.content)}"s"in n.dataset&&(e=t.nextElementSibling).replaceWith(...e.childNodes),e=r.createTreeWalker(r,128),e.currentNode=t,l(e,i),t.data="$s="}t.__w&&t.__w()}a&&a.remove(),n.remove()}})(document);`;

/**
 * @param {string} nonce
 * @returns {string}
 */
export function createInitScript(nonce) {
	return `<script${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>${INIT_SCRIPT}</script>`;
}

/**
 * The browser streams the template into the `<?start name="id">` range, and
 * the script tells hydration it is there. Content for an svg or math parent is
 * wrapped in that element, so the parser gives it that namespace.
 * @param {string} id
 * @param {string} content
 * @param {string} [nonce]
 * @param {string} [ns] `svg` or `math`
 * @returns {string}
 */
export function createSubtree(id, content, nonce, ns) {
	return `<template for="${id}">${ns ? `<${ns}>${content}</${ns}>` : content}</template><script data-p="${id}"${ns ? ' data-s' : ''}${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>$PRS()</script>`;
}

/**
 * Leave a boundary whose fallback is in the response to the client.
 * @param {string} id
 * @param {string} [nonce]
 * @returns {string}
 */
export function createClientRenderInstruction(id, nonce) {
	return `<script data-p="${id}" data-x${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>$PRS()</script>`;
}
