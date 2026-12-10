# preact-render-to-string

## 6.8.4

### Patch Changes

- [#499](https://github.com/preactjs/preact-render-to-string/pull/499) [`a52f799`](https://github.com/preactjs/preact-render-to-string/commit/a52f7991bb422a05e817057426f567d92e2a2f04) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - `renderToPipeableStream` flushes a destination that has a `flush()` method, such as a response behind Express's `compression()` middleware, so the shell and each boundary reach the browser as they render instead of all at the end. `pipe()` returns the destination, and a response that `onShellError` already ended is no longer destroyed.

- [#512](https://github.com/preactjs/preact-render-to-string/pull/512) [`403e256`](https://github.com/preactjs/preact-render-to-string/commit/403e256d3c244e04115bb93a8b29c63b205e59f3) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - `renderToStringAsync` and the streaming renderers call `options.unmount` for a component only once every Suspense boundary below it has rendered, so integrations that release per-component state there (like `@preact/signals`) don't tear it down while a suspended descendant still needs it.

- [#498](https://github.com/preactjs/preact-render-to-string/pull/498) [`3487bd3`](https://github.com/preactjs/preact-render-to-string/commit/3487bd3c7fd61322c25a9db312695ef004c4031a) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - A streamed full document now starts with `<!DOCTYPE html>` when nothing in it suspends too, so a page no longer switches to quirks mode once its data or lazy modules are cached on the server.

- [#507](https://github.com/preactjs/preact-render-to-string/pull/507) [`7427d26`](https://github.com/preactjs/preact-render-to-string/commit/7427d26b6303445ddf92bf2765f4872554aa6a03) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Streamed Suspense boundaries keep the `useId` values a client render gives them with Preact 11: a boundary that retries restarts its ids, and a fallback's ids no longer shift the ids after its boundary.

## 6.8.3

### Patch Changes

- [#494](https://github.com/preactjs/preact-render-to-string/pull/494) [`b217ca7`](https://github.com/preactjs/preact-render-to-string/commit/b217ca774163841b1352a809dd62993a8052a05b) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Handle streaming errors the way React does. An error below a Suspense boundary is reported through `onError` and the boundary is left to the client, only an error outside of every boundary fails the render (`onShellError`). Aborting reports every pending boundary, hands it to the client and ends the response, as does a destination that closes early or a cancelled `renderToReadableStream`.

- [#480](https://github.com/preactjs/preact-render-to-string/pull/480) [`c44af38`](https://github.com/preactjs/preact-render-to-string/commit/c44af383e32036385fedd406dc8438376c199d22) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Render Suspense fallbacks for recoverable values during string and streaming renders.

- [#491](https://github.com/preactjs/preact-render-to-string/pull/491) [`15daddd`](https://github.com/preactjs/preact-render-to-string/commit/15daddd0eb9d97029a916f2fd12137b1beba4d76) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Skip `on*` props instead of serializing them as attributes, matching Preact, which only binds function values as event listeners.

- [#493](https://github.com/preactjs/preact-render-to-string/pull/493) [`aa58c1c`](https://github.com/preactjs/preact-render-to-string/commit/aa58c1ca28013cac9f8cf9c14b49dfc338e38071) Thanks [@saxymofo](https://github.com/saxymofo)! - Set the component's `_globalContext` so `use(Context)` from `preact/compat` (Preact 11) resolves the nearest provider instead of throwing.

## 6.8.2

### Patch Changes

- [#485](https://github.com/preactjs/preact-render-to-string/pull/485) [`2dd9a3a`](https://github.com/preactjs/preact-render-to-string/commit/2dd9a3ada5793e318f85d2a099cb318d06ebde7d) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix `renderToStringAsync` stringifying suspended children inside precompiled JSX templates

- [#489](https://github.com/preactjs/preact-render-to-string/pull/489) [`7be3108`](https://github.com/preactjs/preact-render-to-string/commit/7be31085361b28f08d008590b7722450fd8698ae) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Use Preact's VNode recognition across renderers.

## 6.8.1

### Patch Changes

- [#482](https://github.com/preactjs/preact-render-to-string/pull/482) [`a4b9e49`](https://github.com/preactjs/preact-render-to-string/commit/a4b9e49aa2cb1bbd80af9f5a1466b67fd8e83fb3) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Encode attribute values after string coercion so arrays and objects are serialized consistently with string attributes.

## 6.8.0

### Minor Changes

- [#472](https://github.com/preactjs/preact-render-to-string/pull/472) [`2dff53d`](https://github.com/preactjs/preact-render-to-string/commit/2dff53d461c735756d58063d09548f5f2486f65b) Thanks [@jacob-ebey](https://github.com/jacob-ebey)! - Replaces the second `context` argument in our streaming functions with an `options` object, the `context` moves to the third position.
  
  Streaming is considered alpha so we're making this breaking change deliberately as part of a minor.

### Patch Changes

- [#464](https://github.com/preactjs/preact-render-to-string/pull/464) [`455daf5`](https://github.com/preactjs/preact-render-to-string/commit/455daf5093ebfe9ee577ec738ee5c3a5edc05b29) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Call `options._root` before the render-to-string invocation

- [#475](https://github.com/preactjs/preact-render-to-string/pull/475) [`4e92059`](https://github.com/preactjs/preact-render-to-string/commit/4e92059ec2fd5623af67c32ee06e08ff979e9066) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Use Node's `Writable` type for `renderToPipeableStream` destinations.

- [#444](https://github.com/preactjs/preact-render-to-string/pull/444) [`e5ff19f`](https://github.com/preactjs/preact-render-to-string/commit/e5ff19f53d5941c69e7c6c7d507be77131181928) Thanks [@dsherret](https://github.com/dsherret)! - fix: use cjs types instead of esm for jsx export to fix default export from esm

- [#477](https://github.com/preactjs/preact-render-to-string/pull/477) [`4b80672`](https://github.com/preactjs/preact-render-to-string/commit/4b806722add1d4fcd4df72a7f1e20e54ef50a593) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Preserve client-rendered content when delayed streaming chunks arrive after hydration.

- [#471](https://github.com/preactjs/preact-render-to-string/pull/471) [`0ce2b84`](https://github.com/preactjs/preact-render-to-string/commit/0ce2b84fa709d0ea958b19b807bbb40bff8b1045) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Keep Preact option hooks isolated for the lifetime of asynchronous renders.

- [#476](https://github.com/preactjs/preact-render-to-string/pull/476) [`5b1d509`](https://github.com/preactjs/preact-render-to-string/commit/5b1d50981b01dd4baeae131ee7da40f180ce5a9e) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Replace streamed Suspense fallbacks when the resolved content is empty.

## 6.7.0

### Minor Changes

- [#450](https://github.com/preactjs/preact-render-to-string/pull/450) [`dbc692f`](https://github.com/preactjs/preact-render-to-string/commit/dbc692fd60a9187174491a085d60e635560cb8c6) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Adjust the comment-marker for streaming to be the same as renderToStringAsync where we use \$s

### Patch Changes

- [#461](https://github.com/preactjs/preact-render-to-string/pull/461) [`e32a4cd`](https://github.com/preactjs/preact-render-to-string/commit/e32a4cd8e7cb06d906a8854616d109c2d2a0189f) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Reject unsafe namespaced attribute names before normalizing SVG/XML attribute casing.

## 6.6.7

### Patch Changes

- [#457](https://github.com/preactjs/preact-render-to-string/pull/457) [`ce6ef71`](https://github.com/preactjs/preact-render-to-string/commit/ce6ef7153113af70c32ee952d0fbce01e0115de4) Thanks [@lemonmade](https://github.com/lemonmade)! - fix: renderToStringAsync produces commas for suspended components with complex children

## 6.6.6

### Patch Changes

- [#446](https://github.com/preactjs/preact-render-to-string/pull/446) [`b7b288c`](https://github.com/preactjs/preact-render-to-string/commit/b7b288c68ed8c97ed8eb6c26929111debdc03435) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix issues regarding streaming full HTML documents

## 6.6.5

### Patch Changes

- [#439](https://github.com/preactjs/preact-render-to-string/pull/439) [`d9ecbf1`](https://github.com/preactjs/preact-render-to-string/commit/d9ecbf1770debaa20f882acf0b19f1481a7cf2ed) Thanks [@nwalters512](https://github.com/nwalters512)! - Ensure `useId()` produces unique IDs when using the JSX renderer

## 6.6.4

### Patch Changes

- [#436](https://github.com/preactjs/preact-render-to-string/pull/436) [`6bce3dd`](https://github.com/preactjs/preact-render-to-string/commit/6bce3dda733777ab8c791c49a0a3210ebf4d83e0) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Ensure that in streaming mode throwing a suspension multiple times from the same component works

## 6.6.3

### Patch Changes

- [#432](https://github.com/preactjs/preact-render-to-string/pull/432) [`62c87e4`](https://github.com/preactjs/preact-render-to-string/commit/62c87e4204e16e615c04377e254e7ead5a93e3a2) Thanks [@nwalters512](https://github.com/nwalters512)! - Preserve whitespace in `<pre>`/`<textarea>` when using `pretty: true`

## 6.6.2

### Patch Changes

- [#430](https://github.com/preactjs/preact-render-to-string/pull/430) [`f2455d8`](https://github.com/preactjs/preact-render-to-string/commit/f2455d840e198dab4df0f38e55b399b931e152a4) Thanks [@reteps](https://github.com/reteps)! - Fix JSX renderer to correctly render enumerated properties

## 6.6.1

### Patch Changes

- [#427](https://github.com/preactjs/preact-render-to-string/pull/427) [`f3f7aab`](https://github.com/preactjs/preact-render-to-string/commit/f3f7aab4805b4fb50be5c4ca7214e1b3c4adb105) Thanks [@rschristian](https://github.com/rschristian)! - Correct semver range to support _beta_ releases of Preact v11

## 6.6.0

### Minor Changes

- [#376](https://github.com/preactjs/preact-render-to-string/pull/376) [`81e7da3`](https://github.com/preactjs/preact-render-to-string/commit/81e7da321da925dbd8eba345ecbd46b1cf456b69) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Insert comment markers for suspended trees, only in renderToStringAsync

### Patch Changes

- [#425](https://github.com/preactjs/preact-render-to-string/pull/425) [`e750ba1`](https://github.com/preactjs/preact-render-to-string/commit/e750ba1fc2e5f37c0ee25d303f71d70e8d82e2f9) Thanks [@rschristian](https://github.com/rschristian)! - Expand semver range to support the upcoming v11 beta release

* [#413](https://github.com/preactjs/preact-render-to-string/pull/413) [`27f340b`](https://github.com/preactjs/preact-render-to-string/commit/27f340b6e7d77ec7775a49a78d105cad26fa0857) Thanks [@f0x52](https://github.com/f0x52)! - Fix async rendering of multiple suspended components in a single Suspense boundary

- [#424](https://github.com/preactjs/preact-render-to-string/pull/424) [`e7d241c`](https://github.com/preactjs/preact-render-to-string/commit/e7d241ceae0fc1f3793ec9de941bcfb436acbc6c) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix support for signals, we need to detect and unwrap the signal

* [#423](https://github.com/preactjs/preact-render-to-string/pull/423) [`ec0b614`](https://github.com/preactjs/preact-render-to-string/commit/ec0b614a3692bf0cfe3fd20bc330b263dd457def) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Add support for new component bits

- [#417](https://github.com/preactjs/preact-render-to-string/pull/417) [`441dea2`](https://github.com/preactjs/preact-render-to-string/commit/441dea2ad420607306610e6cb3f4697a495cc4a5) Thanks [@rschristian](https://github.com/rschristian)! - Only abort/report errors from `renderToPipeableStream()` if the stream hasn't already been closed

## 6.5.13

### Patch Changes

- [#408](https://github.com/preactjs/preact-render-to-string/pull/408) [`8e8e8ac`](https://github.com/preactjs/preact-render-to-string/commit/8e8e8acc588436938ad036cea7982ba5c4728e8a) Thanks [@f0x52](https://github.com/f0x52)! - Ensure that the `_parent` is kept around across multiple suspensions and avoid circular references.
  In doing so our `useId` hook should always output unique ids during renderingToString.

* [#409](https://github.com/preactjs/preact-render-to-string/pull/409) [`2afaf31`](https://github.com/preactjs/preact-render-to-string/commit/2afaf31c0093549c6a6519be0e3c026648a9338a) Thanks [@f0x52](https://github.com/f0x52)! - Ensure the renderToStream types of `/stream` and `/stream-node` accept a generic for the props of the passed in VNode

- [#405](https://github.com/preactjs/preact-render-to-string/pull/405) [`0a698f6`](https://github.com/preactjs/preact-render-to-string/commit/0a698f68daf2aee2fa6ea07481dc1980ec5d1de3) Thanks [@f0x52](https://github.com/f0x52)! - renderToPipeableStream: expose errors through onError, no longer emit un-catchable error event on internal stream

## 6.5.12

### Patch Changes

- [#403](https://github.com/preactjs/preact-render-to-string/pull/403) [`ed720ef`](https://github.com/preactjs/preact-render-to-string/commit/ed720ef98bffde2c84fb2a33ea7db3241825f3e2) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Improve performance by pre-allocating arrays

* [#397](https://github.com/preactjs/preact-render-to-string/pull/397) [`6db4f95`](https://github.com/preactjs/preact-render-to-string/commit/6db4f95ab3fc303b754765c11e64a72d9583d87b) Thanks [@rschristian](https://github.com/rschristian)! - Switch `HTML_LOWER_CASE` regex to match all from line start for a marginal perf benefit.

## 6.5.11

### Patch Changes

- [#393](https://github.com/preactjs/preact-render-to-string/pull/393) [`62ade27`](https://github.com/preactjs/preact-render-to-string/commit/62ade2779e9956287b53cb4b608bdba671a5e3ac) Thanks [@rschristian](https://github.com/rschristian)! - Fix `spellcheck={false}` not rendering as `spellcheck="false"`

## 6.5.10

### Patch Changes

- [#391](https://github.com/preactjs/preact-render-to-string/pull/391) [`d80e4dc`](https://github.com/preactjs/preact-render-to-string/commit/d80e4dccecbc7394d2eb903b85a2a8d31a12c8cb) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Allow any value for `class` + `className` as long as it's stringified to match browser behavior.

## 6.5.9

### Patch Changes

- [#388](https://github.com/preactjs/preact-render-to-string/pull/388) [`4621fa3`](https://github.com/preactjs/preact-render-to-string/commit/4621fa3339324fef30894f28a2d57ce4dfe9f5ef) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix `spellCheck={false}` not rendering as `spellcheck="false"`

## 6.5.8

### Patch Changes

- [#386](https://github.com/preactjs/preact-render-to-string/pull/386) [`220ad45`](https://github.com/preactjs/preact-render-to-string/commit/220ad45cc2674cc7d927ca52d555ea8e5ec2ddbc) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Add async benchmarks and iterate on perf improvements

* [#383](https://github.com/preactjs/preact-render-to-string/pull/383) [`883e02b`](https://github.com/preactjs/preact-render-to-string/commit/883e02bac3277daea157d996fbed406a71bf2901) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - General performance optimisations

- [#385](https://github.com/preactjs/preact-render-to-string/pull/385) [`45b8e8b`](https://github.com/preactjs/preact-render-to-string/commit/45b8e8b2f4ee1a9653601560ca363ae87b56e0d9) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Improve perf a bit by hoisting the typeof check to reduce calling typeof

## 6.5.7

### Patch Changes

- [#381](https://github.com/preactjs/preact-render-to-string/pull/381) [`481b4f3`](https://github.com/preactjs/preact-render-to-string/commit/481b4f3c6602d9cdab1f8c3c884edb938099c603) Thanks [@rschristian](https://github.com/rschristian)! - Support `dangerouslySetInnerHTML={undefined}` with `renderToStringAsync`

## 6.5.6

### Patch Changes

- [#378](https://github.com/preactjs/preact-render-to-string/pull/378) [`054dae0`](https://github.com/preactjs/preact-render-to-string/commit/054dae0ae9dc0ab5b86c1c7fd9712b640a09111d) Thanks [@ccouzens](https://github.com/ccouzens)! - Fix issue where preactRenderToString returns a promise of a promise

## 6.5.5

### Patch Changes

- [#372](https://github.com/preactjs/preact-render-to-string/pull/372) [`bebe4bf`](https://github.com/preactjs/preact-render-to-string/commit/bebe4bf807f663ed795f1f039222a9a71f741dad) Thanks [@jacob-ebey](https://github.com/jacob-ebey)! - fix: stop client runtime from being corrupted
  fix: insert ooo chunks in the proper order

## 6.5.4

### Patch Changes

- [#370](https://github.com/preactjs/preact-render-to-string/pull/370) [`7871a51`](https://github.com/preactjs/preact-render-to-string/commit/7871a5145183f205b013238b8442a6bc28f5db89) Thanks [@dbergey](https://github.com/dbergey)! - Fix incorrect type for renderToPipeableStream

## 6.5.3

### Patch Changes

- [#362](https://github.com/preactjs/preact-render-to-string/pull/362) [`3044ac2`](https://github.com/preactjs/preact-render-to-string/commit/3044ac204dd6ff416fb63aa778616cbce40fc043) Thanks [@rschristian](https://github.com/rschristian)! - Correct stream exports

* [#367](https://github.com/preactjs/preact-render-to-string/pull/367) [`8c7e08f`](https://github.com/preactjs/preact-render-to-string/commit/8c7e08f121d4fb5967c0fc63b6aafd45e1613162) Thanks [@rschristian](https://github.com/rschristian)! - Add types for `/stream` and `/stream-node` exports

## 6.5.2

### Patch Changes

- [#360](https://github.com/preactjs/preact-render-to-string/pull/360) [`689e88d`](https://github.com/preactjs/preact-render-to-string/commit/689e88d9db6e14ea101d37f2a454afb96f926594) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Correctly render `null` as an `__html` value as an empty string

## 6.5.1

### Patch Changes

- [#356](https://github.com/preactjs/preact-render-to-string/pull/356) [`4430ecf`](https://github.com/preactjs/preact-render-to-string/commit/4430ecfff5b3c400721295e34f61c6cc0d55c62d) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Add back publish with provenance

## 6.5.0

### Minor Changes

- [#354](https://github.com/preactjs/preact-render-to-string/pull/354) [`a004914`](https://github.com/preactjs/preact-render-to-string/commit/a0049143e73b3710eeb4c4250c4e03b2a1ff6643) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Introduce a streaming renderer which can be imported from `preact-render-to-string/stream` and `preact-render-to-string/stream-node`

### Patch Changes

- [#354](https://github.com/preactjs/preact-render-to-string/pull/354) [`a004914`](https://github.com/preactjs/preact-render-to-string/commit/a0049143e73b3710eeb4c4250c4e03b2a1ff6643) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Ensure `popoverTarget` and `popoverTargetAction` are serialized to lower case

* [#354](https://github.com/preactjs/preact-render-to-string/pull/354) [`a004914`](https://github.com/preactjs/preact-render-to-string/commit/a0049143e73b3710eeb4c4250c4e03b2a1ff6643) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix for shallow rendering incorrectly transforming Fragments into other nodes

- [#354](https://github.com/preactjs/preact-render-to-string/pull/354) [`a004914`](https://github.com/preactjs/preact-render-to-string/commit/a0049143e73b3710eeb4c4250c4e03b2a1ff6643) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Ensure `cellPadding`, `cellSpacing`, and `useMap` are serialized to lower case

* [#354](https://github.com/preactjs/preact-render-to-string/pull/354) [`a004914`](https://github.com/preactjs/preact-render-to-string/commit/a0049143e73b3710eeb4c4250c4e03b2a1ff6643) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - streaming rendering with Suspense boundaries as flush trigger

## 6.4.2

### Patch Changes

- [#347](https://github.com/preactjs/preact-render-to-string/pull/347) [`7bc77a3`](https://github.com/preactjs/preact-render-to-string/commit/7bc77a3cb859069cddf0befc9bd247b2a137f10a) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix JSX template being detected as a top level Fragment when Deno's jsx `precompile` option is used

* [#348](https://github.com/preactjs/preact-render-to-string/pull/348) [`303b8c0`](https://github.com/preactjs/preact-render-to-string/commit/303b8c0990f74648b23343c9e725899122cbded1) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Perf: Remove unnecessary closure when rendering child nodes

## 6.4.1

### Patch Changes

- [#344](https://github.com/preactjs/preact-render-to-string/pull/344) [`27a8b0e`](https://github.com/preactjs/preact-render-to-string/commit/27a8b0e0654663e31df01e03f5bf34c74ec76e67) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Ensure commonjs also has the async export

* [#336](https://github.com/preactjs/preact-render-to-string/pull/336) [`c46fb59`](https://github.com/preactjs/preact-render-to-string/commit/c46fb593eaf0c0be699acba6b9953dd01da0ea81) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix error thrown after suspending not being rethrown.

- [#339](https://github.com/preactjs/preact-render-to-string/pull/339) [`4462822`](https://github.com/preactjs/preact-render-to-string/commit/44628228dec6b10c59023c21e17a140f205ed0c9) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix invalid parent pointer empty value when rendering a suspended vnode

## 6.4.0

### Minor Changes

- [#333](https://github.com/preactjs/preact-render-to-string/pull/333) [`6acc97a`](https://github.com/preactjs/preact-render-to-string/commit/6acc97aee994bd8291564032307f301745c1ed18) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Allow prepass like behavior where a Promise
  will be awaited and then continued, this is done with
  the new `renderToStringAsync` export

### Patch Changes

- [#326](https://github.com/preactjs/preact-render-to-string/pull/326) [`87d8c21`](https://github.com/preactjs/preact-render-to-string/commit/87d8c21e61c8fb9c1ec9d8d69a826bfb3e5db9af) Thanks [@Geo25rey](https://github.com/Geo25rey)! - fix external type definitions of `renderToString`

* [#329](https://github.com/preactjs/preact-render-to-string/pull/329) [`0a0d0ce`](https://github.com/preactjs/preact-render-to-string/commit/0a0d0ceba22d89fa82a177305c7e44aa22202398) Thanks [@acelaya](https://github.com/acelaya)! - Remove incorrect second default export from jsx.d.ts

## 6.3.1

### Patch Changes

- [#324](https://github.com/preactjs/preact-render-to-string/pull/324) [`6bf321d`](https://github.com/preactjs/preact-render-to-string/commit/6bf321d31d97d679910f892d4310ae79b3a70e84) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix mapped children not working with Deno's new precompile JSX transform.

## 6.3.0

### Minor Changes

- [`926827c`](https://github.com/preactjs/preact-render-to-string/commit/926827c0745889545a97774535e778da3c808dd0) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Add support for precompiled JSX transform, see https://deno.com/blog/v1.38#fastest-jsx-transform. Compared to traditional JSX transforms, the precompiled JSX transform tries to pre-serialize as much of the JSX as possible. That way less objects need to be created and serialized which relieves a lot of GC pressure.

  ```jsx
  // input
  <div class="foo">hello</div>;

  // output
  const tpl = [`<div class="foo">hello</div>`];
  jsxTemplate(tpl);
  ```

## 6.2.2

### Patch Changes

- [#315](https://github.com/preactjs/preact-render-to-string/pull/315) [`f1d81be`](https://github.com/preactjs/preact-render-to-string/commit/f1d81be1e56d64bf7bf0ecc975a7b54d2db2ad45) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - avoid adding double colon for namespaced attributes

## 6.2.1

### Patch Changes

- [#308](https://github.com/preactjs/preact-render-to-string/pull/308) [`a331699`](https://github.com/preactjs/preact-render-to-string/commit/a331699666e38d33554bdd85fb1afdef82051ec5) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix incorrect casing of HTML attributes and SVG attributes

* [#310](https://github.com/preactjs/preact-render-to-string/pull/310) [`017a8bb`](https://github.com/preactjs/preact-render-to-string/commit/017a8bb41211f88ee01138b0830005fac1c93e02) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix casing of namespaced attribute names

- [#311](https://github.com/preactjs/preact-render-to-string/pull/311) [`bccd1d6`](https://github.com/preactjs/preact-render-to-string/commit/bccd1d6b4094a8481282484b0d6ca20677ce2532) Thanks [@gpoitch](https://github.com/gpoitch)! - Apply attribute name handling in pretty mode

## 6.2.0

### Minor Changes

- [#305](https://github.com/preactjs/preact-render-to-string/pull/305) [`568f139`](https://github.com/preactjs/preact-render-to-string/commit/568f139a6c7916e0b6eebb7c51f1abf035850b7c) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Add support for error boundaries via `componentDidCatch` and `getDerivedStateFromError`

  This feature is disabled by default and can be enabled by toggling the `errorBoundaries` option:

  ```js
  import { options } from "preact";

  // Enable error boundaries
  options.errorBoundaries = true;
  ```

## 6.1.0

### Minor Changes

- [#301](https://github.com/preactjs/preact-render-to-string/pull/301) [`659b456`](https://github.com/preactjs/preact-render-to-string/commit/659b45623093ae0a93cb29354b069a25cf6351b5) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Add experimental ability to render HTML comments via `<Fragment UNSTABLE_comment="my-comment" />`. When the `UNSTABLE_comment` prop is present all children of that `Fragment` will be ignored and a HTML comment will be rendered instead. This feature is added to allow framework authors to experiment with marking DOM for hydration in the client. Note that it's marked as unstable and might change in the future.

## 6.0.3

### Patch Changes

- [#298](https://github.com/preactjs/preact-render-to-string/pull/298) [`6a4b8ed`](https://github.com/preactjs/preact-render-to-string/commit/6a4b8edc3b60038d2dc539a9652db806c5c24616) Thanks [@shinyama-k](https://github.com/shinyama-k)! - Fix to add type file for jsx.js

## 6.0.2

### Patch Changes

- [#294](https://github.com/preactjs/preact-render-to-string/pull/294) [`637b302`](https://github.com/preactjs/preact-render-to-string/commit/637b3021ff05a0729a1a7c0eb965ce3fc3556af6) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Bring back exports from 5.x to make migration easier

## 6.0.1

### Patch Changes

- [#292](https://github.com/preactjs/preact-render-to-string/pull/292) [`8f4692c`](https://github.com/preactjs/preact-render-to-string/commit/8f4692c49277591819acb74808a0e28f7cb30c2f) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix error in commonjs entry point

## 6.0.0

### Major Changes

- [#241](https://github.com/preactjs/preact-render-to-string/pull/241) [`e8cbf66`](https://github.com/preactjs/preact-render-to-string/commit/e8cbf66b2620842671b5c95817454ff2ddb0e450) Thanks [@developit](https://github.com/developit)! - Improve performance by another 5-10% using `switch` and short-circuiting, and move pretty-printing from into `preact-render-to-string/jsx`.

* [#282](https://github.com/preactjs/preact-render-to-string/pull/282) [`6376f62`](https://github.com/preactjs/preact-render-to-string/commit/6376f62309ec19482ded68406a03910ad6de57d1) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Remove trailing space for void_elements, this could fail some test_assertions as
  `<img />` will become `<img/>`, the other `VOID_ELEMENTS` this will be applied for
  can be found [here](https://github.com/preactjs/preact-render-to-string/blob/remove-trailing-space/src/index.js#L368-L385)

- [#286](https://github.com/preactjs/preact-render-to-string/pull/286) [`7a8b590`](https://github.com/preactjs/preact-render-to-string/commit/7a8b590237a70e8708e46cb1d92ab24327f60160) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Remove the castin to VNode for `preact/debug`, this is fixed in Preact >= 10.13.0

### Patch Changes

- [#286](https://github.com/preactjs/preact-render-to-string/pull/286) [`7a8b590`](https://github.com/preactjs/preact-render-to-string/commit/7a8b590237a70e8708e46cb1d92ab24327f60160) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Change style calculation to use a Set rather than Regex

* [#285](https://github.com/preactjs/preact-render-to-string/pull/285) [`a0546fe`](https://github.com/preactjs/preact-render-to-string/commit/a0546fe6a008eca54edfcd97f775c4b5581d086c) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix CJS export

- [#288](https://github.com/preactjs/preact-render-to-string/pull/288) [`0b04860`](https://github.com/preactjs/preact-render-to-string/commit/0b0486029ca10a846c368a0ab404e4b2e8eb96d6) Thanks [@glenchao](https://github.com/glenchao)! - Enumerate draggable attribute, so the output isn't `draggable` but `draggable="true"`

* [#283](https://github.com/preactjs/preact-render-to-string/pull/283) [`3defa9d`](https://github.com/preactjs/preact-render-to-string/commit/3defa9dab48cc7379c9135d92273fbb7f886cab0) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Follow up fixes to #278

- [#289](https://github.com/preactjs/preact-render-to-string/pull/289) [`07ebc66`](https://github.com/preactjs/preact-render-to-string/commit/07ebc66bb76b775cae58b5163acf2943ec72c8bf) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Support `data` attribute

* [#270](https://github.com/preactjs/preact-render-to-string/pull/270) [`5c6877d`](https://github.com/preactjs/preact-render-to-string/commit/5c6877d13d60b4cdd87632ac3052b006207568ff) Thanks [@developit](https://github.com/developit)! - improve unmount option hook call performance

- [#278](https://github.com/preactjs/preact-render-to-string/pull/278) [`8cf7cef`](https://github.com/preactjs/preact-render-to-string/commit/8cf7cef0e96b3e48ffea5fcf4f76db6410de8346) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Improve performance by
  - storing the void_elements in a Set
  - hoisting the `x-link` regex
  - remove case-insensitive from regexes and calling `.toLowerCase()` instead
  - caching suffixes for css-props

## 5.2.6

### Patch Changes

- [#257](https://github.com/preactjs/preact-render-to-string/pull/257) [`8b944b2`](https://github.com/preactjs/preact-render-to-string/commit/8b944b28be64d470a947f999153c9b64b078f7a8) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix `preact/debug` incorrectly throwing errors on text children

## 5.2.5

### Patch Changes

- [#246](https://github.com/preactjs/preact-render-to-string/pull/246) [`ad35c4c`](https://github.com/preactjs/preact-render-to-string/commit/ad35c4c931db37837761038d33ae71fa31ebc9e3) Thanks [@developit](https://github.com/developit) and [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix object and function children being rendered as `undefined`

* [#248](https://github.com/preactjs/preact-render-to-string/pull/248) [`aa12b3c`](https://github.com/preactjs/preact-render-to-string/commit/aa12b3c61528813c7a3978410d1d551afbdb08ba) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Fix vnode masks not matching with core due to top level component Fragments

## 5.2.4

### Patch Changes

- [#242](https://github.com/preactjs/preact-render-to-string/pull/242) [`bd5e5eb`](https://github.com/preactjs/preact-render-to-string/commit/bd5e5eb1c97355d81710c17a10208b1cb3b439a0) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - correctly unmount vnodes

* [#237](https://github.com/preactjs/preact-render-to-string/pull/237) [`dec7a7a`](https://github.com/preactjs/preact-render-to-string/commit/dec7a7a575149187942adb92f644c302db4b0599) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - add parent and children for useId

## 5.2.3

### Patch Changes

- [#232](https://github.com/preactjs/preact-render-to-string/pull/232) [`2d5ca74`](https://github.com/preactjs/preact-render-to-string/commit/2d5ca74646f2f9f2e9ddeb20ed9c3fc47171c264) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Performance enhancements

* [#238](https://github.com/preactjs/preact-render-to-string/pull/238) [`7cdf4d6`](https://github.com/preactjs/preact-render-to-string/commit/7cdf4d67abba622124902e53e016affbbebc647e) Thanks [@developit](https://github.com/developit)! - Fix the order of invocation for the "before diff" (`__b`) and "diffed" [options hooks](https://preactjs.com/guide/v10/options/).

## 5.2.2

### Patch Changes

- [#235](https://github.com/preactjs/preact-render-to-string/pull/235) [`2f6d6e8`](https://github.com/preactjs/preact-render-to-string/commit/2f6d6e8dd0573eb075273c2c9a20d7df289dacc8) Thanks [@marvinhagemeister](https://github.com/marvinhagemeister)! - Remove duplicate type path in `package.json`. Only one of `types` or `typings` is needed.

* [#228](https://github.com/preactjs/preact-render-to-string/pull/228) [`e4fe799`](https://github.com/preactjs/preact-render-to-string/commit/e4fe7992d717eb3cb8740d2d28696bf2ba6c3d1e) Thanks [@developit](https://github.com/developit)! - Improve string encoding performance by ~50%

- [#229](https://github.com/preactjs/preact-render-to-string/pull/229) [`d83def7`](https://github.com/preactjs/preact-render-to-string/commit/d83def7c1765c4ad1665598905531f5157366abd) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Split up hot paths and make separate path for opts.pretty

## 5.2.1

### Patch Changes

- [#224](https://github.com/preactjs/preact-render-to-string/pull/224) [`645f3cb`](https://github.com/preactjs/preact-render-to-string/commit/645f3cb0d5364bcf945cb498e44dcbd381183c90) Thanks [@rschristian](https://github.com/rschristian)! - Ensures `defaultChecked` is serialized as `checked` attribute

* [#225](https://github.com/preactjs/preact-render-to-string/pull/225) [`31ac323`](https://github.com/preactjs/preact-render-to-string/commit/31ac32332c49876b84f73beb1e0732e76283cc5f) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Optimize perf by using smarter string builder

## 5.2.0

### Minor Changes

- [#219](https://github.com/preactjs/preact-render-to-string/pull/219) [`250c15f`](https://github.com/preactjs/preact-render-to-string/commit/250c15fbc01e28c3934689e2a846e441709d829f) Thanks [@developit](https://github.com/developit)! - Implement hook state settling. Setting hook state during the execution of a function component (eg: in `useMemo`) will now re-render the component and use the final result. Previously, these updates were dropped.

## 5.1.21

### Patch Changes

- [#215](https://github.com/preactjs/preact-render-to-string/pull/215) [`a8672db`](https://github.com/preactjs/preact-render-to-string/commit/a8672db2be9eb96f29d778d1fcea58d00cb5ce44) Thanks [@AleksandrHovhannisyan](https://github.com/AleksandrHovhannisyan)! - Don't add selected attribute to <option> elements if they already contain that attribute

## 5.1.20

### Patch Changes

- [#209](https://github.com/preactjs/preact-render-to-string/pull/209) [`298d05e`](https://github.com/preactjs/preact-render-to-string/commit/298d05e5a29620ee9865b4cdb14c28464eebbd47) Thanks [@rschristian](https://github.com/rschristian)! - On empty className w/ compat, class attribute will no longer be duplicated

* [#205](https://github.com/preactjs/preact-render-to-string/pull/205) [`6d47c5a`](https://github.com/preactjs/preact-render-to-string/commit/6d47c5ae3821a11232d865687e97b1d37faa955f) Thanks [@JoviDeCroock](https://github.com/JoviDeCroock)! - Fix serialize defaultValue as value attribute
