---
'preact-render-to-string': patch
---

`renderToStringAsync` and the streaming renderers read Preact's options hooks again when a suspended subtree resumes, so hooks installed while the render was suspended, for example by a lazily imported `@preact/signals` or `preact/hooks`, take effect. Before, `<p>Count: {count}</p>` in a lazy route threw `Cannot read properties of undefined`. The skip-effects flag stays scoped to synchronous render work.

Resumed subtrees no longer keep the hooks that were active when the render started, which reverses the previous release's "Keep Preact option hooks isolated for the lifetime of asynchronous renders" change. If your app swaps options hooks per request, install a single global hook instead and dispatch to per-request logic via `AsyncLocalStorage`.
