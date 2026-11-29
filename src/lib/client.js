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
// 		// markers by their data
// 		markers = new Map(),
// 		// one iterator over the document's comments, resumed on each patch. A
// 		// chunk's comments are indexed while still in its island, and moving
// 		// them keeps the same nodes
// 		comments = d.createNodeIterator(d, 128),
// 		// index the comments parsed since the last call
// 		scan = (n) => {
// 			while ((n = comments.nextNode())) {
// 				markers.set(n.data, n);
// 			}
// 		},
// 		// Move an island's content into the range of its boundary, then drop the
// 		// island and the empty comment `x` that ended it
// 		patch = (c, x, id, n) => {
// 			id = c.dataset.target;
// 			// index the markers parsed since the last patch
// 			scan();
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
// 						// "$s=": the content is all there, hydration can take it
// 						s.data = "$s=";
// 					}
// 					// a boundary that is waiting to hydrate this range left a callback
// 					if (s.__w) {
// 						s.__w();
// 					}
// 				}
// 			}
// 			x.remove();
// 			c.remove();
// 		};
// 	// when the response ends, drop the islands that were cut off. Hydration
// 	// renders their ranges on the client
// 	d.addEventListener("DOMContentLoaded", () => {
// 		d.querySelectorAll("preact-island").forEach((c) => c.remove());
// 	});
// 	// each chunk is <preact-island hidden data-target="id">..</preact-island><!---->:
// 	// the island is complete once that comment follows it (nodes that something
// 	// else, such as a browser extension, adds in between don't count)
// 	customElements.define(
// 		"preact-island",
// 		class extends HTMLElement {
// 			connectedCallback() {
// 				let c = this,
// 					o = new MutationObserver((n) => {
// 						for (n = c; (n = n.nextSibling) && (n.nodeType != 8 || n.data); );
// 						if (n) {
// 							o.disconnect();
// 							patch(c, n);
// 						}
// 					});
// 				o.observe(c.parentNode, { childList: true });
// 			}
// 		}
// 	);
// })(document);

// To modify the INIT_SCRIPT, uncomment the above code, modify it, and minify it
// (`esbuild --minify --target=es2017` or https://try.terser.org/).
const INIT_SCRIPT = `(r=>{if(customElements.get("preact-island"))return;let s,i,o=new Map,d=r.createNodeIterator(r,128),c=e=>{for(;e=d.nextNode();)o.set(e.data,e)},n=(e,l,t,a)=>{for(t=e.dataset.target,c(),s=o.get("$s?"+t),i=o.get("/$s?"+t),a=i&&s;a&&a!=i;a=a.nextSibling);if(a&&s.data=="$s?"+t){if("x"in e.dataset)s.data="$s!";else{for(;(a=s.nextSibling)!=i;)a.remove();for(("s"in e.dataset)&&(a=e.firstChild).replaceWith(...a.childNodes);a=e.firstChild;)i.before(a);s.data="$s="}s.__w&&s.__w()}l.remove(),e.remove()};r.addEventListener("DOMContentLoaded",()=>{r.querySelectorAll("preact-island").forEach(e=>e.remove())}),customElements.define("preact-island",class extends HTMLElement{connectedCallback(){let e=this,l=new MutationObserver(t=>{for(t=e;(t=t.nextSibling)&&(t.nodeType!=8||t.data););t&&(l.disconnect(),n(e,t))});l.observe(e.parentNode,{childList:!0})}})})(document);`;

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
