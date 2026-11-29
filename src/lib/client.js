import { encodeEntities } from './util.js';

/* eslint-disable no-var, key-spacing, object-curly-spacing, prefer-arrow-callback, semi, keyword-spacing */

// // Inlined as written: no optional chaining or logical assignment
// ((d) => {
// 	let s,
// 		e,
// 		// markers by their data; the first one in the document wins (reparsing a
// 		// namespace recreates nested markers)
// 		markers = new Map(),
// 		// one iterator over the document's comments, resumed on each call
// 		comments = d.createNodeIterator(d, 128),
// 		// index the comments that the iterator or walker `w` yields, until `end`
// 		scan = (w, end, n, m) => {
// 			while ((n = w.nextNode()) && n != end) {
// 				m = markers.get(n.data);
// 				if (!m || !m.isConnected) {
// 					markers.set(n.data, n);
// 				}
// 			}
// 		};
// 	// when the response ends, ranges still pending go to the client
// 	d.addEventListener("DOMContentLoaded", () => {
// 		scan(comments);
// 		// ranges whose content never arrived go to the client
// 		markers.forEach((m) => {
// 			if (m.data[2] == "?") {
// 				m.data = "$s!";
// 				if (m.__w) {
// 					m.__w();
// 				}
// 			}
// 		});
// 	});
// 	// each chunk is <template for="id">..</template><script data-p="id">$PRS()</script>:
// 	// the same script text everywhere, so one CSP hash covers it. Native DPU
// 	// streams the template into the range, otherwise $PRS patches it. data-x
// 	// without a template hands the range to the client.
// 	window.$PRS = (c = d.currentScript, id = c.dataset.p) => {
// 		let t = c.previousElementSibling,
// 			n;
// 		if (t && !t.matches('template[for="' + id + '"]')) {
// 			t = null;
// 		}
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
const INIT_SCRIPT = `(n=>{let i,r,o=new Map,d=n.createNodeIterator(n,128),l=(a,s,t,e)=>{for(;(t=a.nextNode())&&t!=s;)e=o.get(t.data),(!e||!e.isConnected)&&o.set(t.data,t)};n.addEventListener("DOMContentLoaded",()=>{l(d),o.forEach(a=>{a.data[2]=="?"&&(a.data="$s!",a.__w&&a.__w())})}),window.$PRS=(a=n.currentScript,s=a.dataset.p)=>{let t=a.previousElementSibling,e;for(t&&!t.matches('template[for="'+s+'"]')&&(t=null),l(d),i=o.get("$s?"+s),r=o.get("/$s?"+s),e=r&&i;e&&e!=r;e=e.nextSibling);if(e&&i.data=="$s?"+s){if(e=i.nextSibling,"x"in a.dataset||!t&&(e.nodeType==7||/^[?]start/.test(e.data)))i.data="$s!";else{if(t){for(;(e=i.nextSibling)!=r;)e.remove();r.before(t.content)}"s"in a.dataset&&(e=i.nextElementSibling).replaceWith(...e.childNodes),e=n.createTreeWalker(n,128),e.currentNode=i,l(e,r),i.data="$s="}i.__w&&i.__w()}t&&t.remove(),a.remove()}})(document);`;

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
