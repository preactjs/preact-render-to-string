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
// 		},
// 		// Move an island's content into the range of its boundary
// 		patch = (c, id, n) => {
// 			id = c.dataset.target;
// 			// index the markers parsed since the last patch
// 			scan(comments);
// 			s = markers.get("$s?" + id);
// 			// skip a range that is out of the document (the closer must be a sibling)
// 			if ((e = end(s))) {
// 				if (s.__w === 0) {
// 					drop(s, e);
// 				} else if (s.data == "$s?" + id) {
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
// 	// when the response ends, cut-off islands and boundaries still waiting go to
// 	// the client, and unmounted ranges are removed
// 	d.addEventListener("DOMContentLoaded", () => {
// 		d.querySelectorAll("preact-island").forEach((c) => {
// 			if (!c.nextSibling) {
// 				c.dataset.x = "";
// 			}
// 			patch(c);
// 		});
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
const INIT_SCRIPT = `(s=>{if(customElements.get("preact-island"))return;let i,r,l=new Map,n=s.createNodeIterator(s,128),d=(e,a,t,o)=>{for(;(t=e.nextNode())&&t!=a;)o=l.get(t.data),(!o||!o.isConnected)&&l.set(t.data,t)},f=(e,a,t)=>{for(t=(a=e&&l.get("/"+e.data))&&e;t&&t!=a;t=t.nextSibling);return t},c=(e,a,t)=>{for(;(t=e.nextSibling)!=a;)t.remove();a.remove(),e.remove()},h=(e,a,t)=>{if(a=e.dataset.target,d(n),i=l.get("$s?"+a),r=f(i)){if(i.__w===0)c(i,r);else if(i.data=="$s?"+a){if("x"in e.dataset)i.data="$s!";else{for(;(t=i.nextSibling)!=r;)t.remove();for(("s"in e.dataset)&&(t=e.firstChild).replaceWith(...t.childNodes);t=e.firstChild;)r.before(t);t=s.createTreeWalker(s,128),t.currentNode=i,d(t,r),i.data="$s="}i.__w&&i.__w()}}(t=e.nextSibling)&&t.nodeType==8&&!t.data&&t.remove(),e.remove()};s.addEventListener("DOMContentLoaded",()=>{s.querySelectorAll("preact-island").forEach(e=>{e.nextSibling||(e.dataset.x=""),h(e)}),d(n),l.forEach(e=>{e.__w===0?(r=f(e))&&c(e,r):e.__w&&e.data[2]=="?"&&(e.data="$s!",e.__w())})}),customElements.define("preact-island",class extends HTMLElement{connectedCallback(){let e=this,a=new MutationObserver(()=>{e.nextSibling&&(a.disconnect(),h(e))});a.observe(e.parentNode,{childList:!0})}})})(document);`;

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
