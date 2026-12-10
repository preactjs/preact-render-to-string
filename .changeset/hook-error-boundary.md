---
'preact-render-to-string': patch
---

Support `useErrorBoundary` in function components when `options.errorBoundaries` is enabled, previously only class components could catch errors thrown by their children.

Error boundaries no longer treat a suspending child as an error: `renderToStringAsync` waits for it, and a `Suspense` boundary below an error boundary now streams its content instead of the error boundary rendering its fallback. In `renderToStringAsync` an error boundary also catches errors its children throw after they resume from suspending.
