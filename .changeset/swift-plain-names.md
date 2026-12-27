---
'preact-render-to-string': patch
---

Render faster by skipping the attribute name checks for plain lowercase names, scanning text for entities with substring searches and no longer allocating a scope for every rendered vnode.
