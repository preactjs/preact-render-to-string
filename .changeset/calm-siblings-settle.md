---
'preact-render-to-string': patch
---

Fix `renderToStringAsync` leaving a rejection unhandled, which ends a Node process, when one component fails the render while a sibling is still suspended and rejects later. A root component that suspends is now awaited too, instead of rejecting with the thrown promise.
