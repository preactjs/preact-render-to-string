---
'preact-render-to-string': patch
---

Support `useErrorBoundary` in function components when `options.errorBoundaries` is enabled, previously only class components could catch errors thrown by their children.
