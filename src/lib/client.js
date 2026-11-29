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
// 		},
// 		// the closer of `s`, when it's a sibling
// 		end = (s, e, n) => {
// 			for (n = (e = s && markers.get("/" + s.data)) && s; n && n != e; n = n.nextSibling);
// 			return n;
// 		},
// 		// remove a range the client unmounted while pending (`__w` is 0)
// 		drop = (s, e, n) => {
// 			while ((n = s.nextSibling) != e) {
// 				n.remove();
// 			}
// 			e.remove();
// 			s.remove();
// 		};
// 	// when the response ends, boundaries still waiting go to the client, and
// 	// unmounted ranges are removed
// 	d.addEventListener("DOMContentLoaded", () => {
// 		scan(comments);
// 		markers.forEach((m) => {
// 			if (m.__w === 0) {
// 				if ((e = end(m))) {
// 					drop(m, e);
// 				}
// 			} else if (m.__w && m.data[2] == "?") {
// 				m.data = "$s!";
// 				m.__w();
// 			}
// 		});
// 	});
// 	// each chunk is <template for="id">..</template><script data-p="id">$PRS()</script>:
// 	// the same script text everywhere, so one CSP hash covers it. Native DPU
// 	// streams the template into the range, otherwise $PRS patches it. data-x
// 	// without a template hands the range to the client.
// 	window.$PRS = (c = d.currentScript, id = c.dataset.p) => {
// 		let t = c.previousElementSibling,
// 			n,
// 			l;
// 		if (t && !t.matches('template[for="' + id + '"]')) {
// 			t = null;
// 		}
// 		// index the markers parsed since the last call
// 		scan(comments);
// 		s = markers.get("$s?" + id);
// 		// find the closer by id: the streamed content can hold unclosed ranges.
// 		// Skip a range that is out of the document (the closer must be a sibling)
// 		if ((e = end(s))) {
// 			if (s.__w === 0) {
// 				drop(s, e);
// 			} else if (s.data == "$s?" + id) {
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
// 					// DPU can't patch into svg/math, so reparse the content in its
// 					// namespace, restoring the <image> tags the HTML parser made <img>
// 					if (s.parentNode.closest("svg,math")) {
// 						for (n = s.nextSibling; n != e; n = l) {
// 							l = n.nextSibling;
// 							if (n.nodeType == 1) {
// 								n.outerHTML = n.outerHTML.replace(/<img([^>]*)>/g, "<image$1/>");
// 							}
// 						}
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
const INIT_SCRIPT = `(n=>{let i,o,l=new Map,d=n.createNodeIterator(n,128),s=(t,r,e,a)=>{for(;(e=t.nextNode())&&e!=r;)a=l.get(e.data),(!a||!a.isConnected)&&l.set(e.data,e)},f=(t,r,e)=>{for(e=(r=t&&l.get("/"+t.data))&&t;e&&e!=r;e=e.nextSibling);return e},g=(t,r,e)=>{for(;(e=t.nextSibling)!=r;)e.remove();r.remove(),t.remove()};n.addEventListener("DOMContentLoaded",()=>{s(d),l.forEach(t=>{t.__w===0?(o=f(t))&&g(t,o):t.__w&&t.data[2]=="?"&&(t.data="$s!",t.__w())})}),window.$PRS=(t=n.currentScript,r=t.dataset.p)=>{let e=t.previousElementSibling,a,w;if(e&&!e.matches('template[for="'+r+'"]')&&(e=null),s(d),i=l.get("$s?"+r),o=f(i)){if(i.__w===0)g(i,o);else if(i.data=="$s?"+r){if(a=i.nextSibling,"x"in t.dataset||!e&&(a.nodeType==7||/^[?]start/.test(a.data)))i.data="$s!";else{if(e){for(;(a=i.nextSibling)!=o;)a.remove();o.before(e.content)}if(i.parentNode.closest("svg,math"))for(a=i.nextSibling;a!=o;a=w)w=a.nextSibling,a.nodeType==1&&(a.outerHTML=a.outerHTML.replace(/<img([^>]*)>/g,"<image$1/>"));a=n.createTreeWalker(n,128),a.currentNode=i,s(a,o),i.data="$s="}i.__w&&i.__w()}}e&&e.remove(),t.remove()}})(document);`;

/**
 * @param {string} nonce
 * @returns {string}
 */
export function createInitScript(nonce) {
	return `<script${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>${INIT_SCRIPT}</script>`;
}

/**
 * The browser streams the template into the `<?start name="id">` range, and
 * the script tells hydration it is there.
 * @param {string} id
 * @param {string} content
 * @param {string} [nonce]
 * @returns {string}
 */
export function createSubtree(id, content, nonce) {
	return `<template for="${id}">${content}</template><script data-p="${id}"${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>$PRS()</script>`;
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
