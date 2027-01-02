---
'preact-render-to-string': patch
---

Serialize attributes that have no letter after `on`, such as `on:idle`. Browsers never treat them as inline event handlers.
