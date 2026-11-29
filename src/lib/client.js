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
// 		// Move an island's content into the range of its boundary
// 		patch = (c, id, n) => {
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
// 		scan();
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
const INIT_SCRIPT = `(r=>{if(customElements.get("preact-island"))return;let a,s,l=new Map,n=r.createNodeIterator(r,128),d=e=>{for(;e=n.nextNode();)l.set(e.data,e)},o=(e,i,t)=>{for(i=e.dataset.target,d(),a=l.get("$s?"+i),s=l.get("/$s?"+i),t=s&&a;t&&t!=s;t=t.nextSibling);if(t&&a.data=="$s?"+i){if("x"in e.dataset)a.data="$s!";else{for(;(t=a.nextSibling)!=s;)t.remove();for(("s"in e.dataset)&&(t=e.firstChild).replaceWith(...t.childNodes);t=e.firstChild;)s.before(t);a.data="$s="}a.__w&&a.__w()}(t=e.nextSibling)&&t.nodeType==8&&!t.data&&t.remove(),e.remove()};r.addEventListener("DOMContentLoaded",()=>{r.querySelectorAll("preact-island").forEach(e=>{e.nextSibling||(e.dataset.x=""),o(e)}),d(),l.forEach(e=>{e.data[2]=="?"&&(e.data="$s!",e.__w&&e.__w())})}),customElements.define("preact-island",class extends HTMLElement{connectedCallback(){let e=this,i=new MutationObserver(()=>{e.nextSibling&&(i.disconnect(),o(e))});i.observe(e.parentNode,{childList:!0})}})})(document);`;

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
