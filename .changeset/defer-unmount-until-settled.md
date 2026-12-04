---
'preact-render-to-string': patch
---

`renderToStringAsync` and the streaming renderers call `options.unmount` for a component only once every Suspense boundary below it has rendered, so integrations that release per-component state there (like `@preact/signals`) don't tear it down while a suspended descendant still needs it.
