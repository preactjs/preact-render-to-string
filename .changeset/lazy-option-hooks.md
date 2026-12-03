---
'preact-render-to-string': patch
---

`renderToStringAsync` and the streaming renderers read Preact's options hooks again when a suspended subtree resumes, so hooks installed while the render was suspended, for example by a lazily imported `@preact/signals` or `preact/hooks`, take effect. Before, `<p>Count: {count}</p>` in a lazy route threw `Cannot read properties of undefined`. The skip-effects flag stays scoped to synchronous render work.
