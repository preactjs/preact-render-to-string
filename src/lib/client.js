import { encodeEntities } from './util.js';

/* eslint-disable no-var, key-spacing, object-curly-spacing, prefer-arrow-callback, semi, keyword-spacing */

// // Inlined as written: no optional chaining or logical assignment
// ((d) => {
// 	// only the first copy of this script runs
// 	if (customElements.get("preact-island")) {
// 		return;
// 	}
// 	let s,
// 		e,
// 		// markers by their data; the first one in the document wins (reparsing a
// 		// namespace recreates nested markers)
// 		markers = new Map(),
// 		// one iterator over the document's comments, resumed on each patch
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
// 		// Move an island's content into the range of its boundary
// 		patch = (c, id, n) => {
// 			id = c.dataset.target;
// 			// index the markers parsed since the last patch
// 			scan(comments);
// 			s = markers.get("$s?" + id);
// 			e = markers.get("/$s?" + id);
// 			// skip a range that is out of the document (the closer must be a sibling)
// 			for (n = e && s; n && n != e; n = n.nextSibling);
// 			if (n) {
// 				if (s.data == "$s?" + id) {
// 					// "$s!": the client renders this boundary
// 					if ("x" in c.dataset) {
// 						s.data = "$s!";
// 					} else {
// 						while ((n = s.nextSibling) != e) {
// 							n.remove();
// 						}
// 						// svg and math content comes wrapped in an element of its namespace
// 						// (data-s), so the parser gave it the right one
// 						if ("s" in c.dataset) {
// 							(n = c.firstChild).replaceWith(...n.childNodes);
// 						}
// 						while ((n = c.firstChild)) {
// 							e.before(n);
// 						}
// 						// index the nested markers that arrived with the content (a TreeWalker
// 						// isn't tracked by the document like a NodeIterator)
// 						n = d.createTreeWalker(d, 128);
// 						n.currentNode = s;
// 						scan(n, e);
// 						// "$s=": the content is all there, hydration can take it
// 						s.data = "$s=";
// 					}
// 					// a boundary that is waiting to hydrate this range left a callback
// 					if (s.__w) {
// 						s.__w();
// 					}
// 				}
// 			}
// 			// the empty comment that marked the island complete
// 			if ((n = c.nextSibling) && n.nodeType == 8 && !n.data) {
// 				n.remove();
// 			}
// 			c.remove();
// 		};
// 	// when the response ends, cut-off islands and ranges still pending go to the
// 	// client
// 	d.addEventListener("DOMContentLoaded", () => {
// 		d.querySelectorAll("preact-island").forEach((c) => {
// 			if (!c.nextSibling) {
// 				c.dataset.x = "";
// 			}
// 			patch(c);
// 		});
// 		scan(comments);
// 		// boundaries whose content never arrived go to the client
// 		markers.forEach((m) => {
// 			if (m.data[2] == "?") {
// 				m.data = "$s!";
// 				if (m.__w) {
// 					m.__w();
// 				}
// 			}
// 		});
// 	});
// 	// each chunk is <preact-island hidden data-target="id">..</preact-island><!---->:
// 	// the island is complete once a node follows it
// 	customElements.define(
// 		"preact-island",
// 		class extends HTMLElement {
// 			connectedCallback() {
// 				let c = this,
// 					o = new MutationObserver(() => {
// 						if (c.nextSibling) {
// 							o.disconnect();
// 							patch(c);
// 						}
// 					});
// 				o.observe(c.parentNode, { childList: true });
// 			}
// 		}
// 	);
// })(document);

// To modify the INIT_SCRIPT, uncomment the above code, modify it, and minify it
// (`esbuild --minify --target=es2017` or https://try.terser.org/).
const INIT_SCRIPT = `(s=>{if(customElements.get("preact-island"))return;let a,r,l=new Map,f=s.createNodeIterator(s,128),d=(t,i,e,o)=>{for(;(e=t.nextNode())&&e!=i;)o=l.get(e.data),(!o||!o.isConnected)&&l.set(e.data,e)},n=(t,i,e)=>{for(i=t.dataset.target,d(f),a=l.get("$s?"+i),r=l.get("/$s?"+i),e=r&&a;e&&e!=r;e=e.nextSibling);if(e&&a.data=="$s?"+i){if("x"in t.dataset)a.data="$s!";else{for(;(e=a.nextSibling)!=r;)e.remove();for(("s"in t.dataset)&&(e=t.firstChild).replaceWith(...e.childNodes);e=t.firstChild;)r.before(e);e=s.createTreeWalker(s,128),e.currentNode=a,d(e,r),a.data="$s="}a.__w&&a.__w()}(e=t.nextSibling)&&e.nodeType==8&&!e.data&&e.remove(),t.remove()};s.addEventListener("DOMContentLoaded",()=>{s.querySelectorAll("preact-island").forEach(t=>{t.nextSibling||(t.dataset.x=""),n(t)}),d(f),l.forEach(t=>{t.data[2]=="?"&&(t.data="$s!",t.__w&&t.__w())})}),customElements.define("preact-island",class extends HTMLElement{connectedCallback(){let t=this,i=new MutationObserver(()=>{t.nextSibling&&(i.disconnect(),n(t))});i.observe(t.parentNode,{childList:!0})}})})(document);`;

/**
 * @param {string} nonce
 * @returns {string}
 */
export function createInitScript(nonce) {
	return `<script${nonce ? ` nonce="${encodeEntities(nonce)}"` : ''}>${INIT_SCRIPT}</script>`;
}

/**
 * The island moves this into the `$s?id` range once the comment after it arrives.
 * Content for an svg or math parent is wrapped in that element, so the parser
 * gives it that namespace.
 * @param {string} id
 * @param {string} content
 * @param {string} [ns] `svg` or `math`
 * @returns {string}
 */
export function createSubtree(id, content, ns) {
	return `<preact-island hidden data-target="${id}"${ns ? ` data-s><${ns}>${content}</${ns}>` : `>${content}`}</preact-island><!---->`;
}

/**
 * Leave a boundary whose fallback is in the response to the client.
 * @param {string} id
 * @returns {string}
 */
export function createClientRenderInstruction(id) {
	return `<preact-island hidden data-target="${id}" data-x></preact-island><!---->`;
}
