# @sanity-labs/groq-content-mapper

## 0.10.4

### Patch Changes

- [#249](https://github.com/sanity-labs/groq-content-mapper/pull/249) [`4a403ba`](https://github.com/sanity-labs/groq-content-mapper/commit/4a403baed9d7610070096a77ecfd9404c9e9d476) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.10.3

### Patch Changes

- [#243](https://github.com/sanity-labs/groq-content-mapper/pull/243) [`496258a`](https://github.com/sanity-labs/groq-content-mapper/commit/496258aec3b169f4b99f52e37556a897b4d39015) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.10.2

### Patch Changes

- [#233](https://github.com/sanity-labs/groq-content-mapper/pull/233) [`a7a2338`](https://github.com/sanity-labs/groq-content-mapper/commit/a7a2338d2d14e2aa515bc6bd6cc72c22147fa7d5) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.10.1

### Patch Changes

- [#229](https://github.com/sanity-labs/groq-content-mapper/pull/229) [`0380b6e`](https://github.com/sanity-labs/groq-content-mapper/commit/0380b6ef4ba79f6964802d50f8bc2b9c2afa7d09) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.10.0

### Minor Changes

- [#218](https://github.com/sanity-labs/groq-content-mapper/pull/218) [`9d0bd39`](https://github.com/sanity-labs/groq-content-mapper/commit/9d0bd39a19a5a8e233a8339a282f52e5e64183a8) Thanks [@stipsan](https://github.com/stipsan)! - Register each typed `.groq` query on global `SanityQueries` in supplemental TypeScript output, keyed by the query text as written (with any called custom GROQ functions prepended as written), matching `sanity typegen`. Shared image and Portable Text helpers such as `InferImageValue<SanityQueries[keyof SanityQueries]>`, `InferValue<SanityQueries[keyof SanityQueries]>`, and `InferStrictComponents` work without maintaining a manual union of query response types, plain string-literal `client.fetch` calls resolve against `SanityQueries`, and hovering a `.groq` import continues to show only the query type and doc comment. Function-only `.groq` files (`fn ...;`) now emit an empty module with no diagnostics or `SanityQueries` entry when included in a TypeScript program, untyped `.groq` files omit `SanityQueries` so `unknown` never widens the union, and `overloadClientMethods: false` (top-level or per `schemas` entry) opts out of `SanityQueries` registration when multiple schemas hold identical query text with different result types.

## 0.9.0

### Minor Changes

- [#215](https://github.com/sanity-labs/groq-content-mapper/pull/215) [`a94360f`](https://github.com/sanity-labs/groq-content-mapper/commit/a94360faea607ce45ecb495c3fd003f54a4ea70d) Thanks [@stipsan](https://github.com/stipsan)! - Map the generated module back to the `.groq` file, so TypeScript 7.1 shows the type of a projection key or a `$` param on hover in the query, and go to definition and find references on `QueryResponse` and `QueryParams` properties lead to the keys and params that produce them. A call to an undefined custom function is reported at the call, and diagnostics use the position encoding TypeScript negotiates. The content mapper now runs on `ts-content-mapper`: the `ContentMapper` class and the `serveJsonRpc`, `JsonRpcError`, `JsonRpcErrorCode`, `JsonRpcRequest` and `ServeJsonRpcOptions` exports are replaced by `groqContentMapper`, a definition to pass to `runContentMapper`.

## 0.8.1

### Patch Changes

- [#207](https://github.com/sanity-labs/groq-content-mapper/pull/207) [`b6b7974`](https://github.com/sanity-labs/groq-content-mapper/commit/b6b79744c940eba109e36849d1323aa9b2a27fe4) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.8.0

### Minor Changes

- [#203](https://github.com/sanity-labs/groq-content-mapper/pull/203) [`4fe5504`](https://github.com/sanity-labs/groq-content-mapper/commit/4fe5504db5a249dcd6857d397c7003e59c062035) Thanks [@stipsan](https://github.com/stipsan)! - Declare `.groq` in the package's `typescript.contentMapper` manifest, so a `tsconfig.json` entry needs only `package` and `options`: `{"package": "@sanity-labs/groq-content-mapper", "options": {"schema": "./schema.json"}}`. An `extensions` array in the entry still replaces the default. Type a `.groq` file as a `.ts` module instead of `.mts`, so it takes the format of its package: a CommonJS package no longer fails with TS18125 on every `.groq` file, and no longer needs `"type": "module"`. In an ES module package nothing changes.

## 0.7.16

### Patch Changes

- [#199](https://github.com/sanity-labs/groq-content-mapper/pull/199) [`cdece19`](https://github.com/sanity-labs/groq-content-mapper/commit/cdece19a85177df1c7ae4e999c63ce742ea66631) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.15

### Patch Changes

- [#188](https://github.com/sanity-labs/groq-content-mapper/pull/188) [`563dd27`](https://github.com/sanity-labs/groq-content-mapper/commit/563dd2757776ea091b0442261e9acf24d2d0310c) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.7.14

### Patch Changes

- [#170](https://github.com/sanity-labs/groq-content-mapper/pull/170) [`bf3ed5f`](https://github.com/sanity-labs/groq-content-mapper/commit/bf3ed5fcb6463fd585ac8174307e49f3ddf105d5) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Rebuild the published WebAssembly after Rust source or dependency changes.

## 0.7.13

### Patch Changes

- [#177](https://github.com/sanity-labs/groq-content-mapper/pull/177) [`0e64939`](https://github.com/sanity-labs/groq-content-mapper/commit/0e6493980c807f8f43f1f36a53268f807c83a45f) Thanks [@stipsan](https://github.com/stipsan)! - Rebuild the published WebAssembly for the Rust 1.100.1 toolchain pin.

## 0.7.12

### Patch Changes

- [#173](https://github.com/sanity-labs/groq-content-mapper/pull/173) [`5ad2ef3`](https://github.com/sanity-labs/groq-content-mapper/commit/5ad2ef3d36b105e9ae7f47be7ddac9c030771662) Thanks [@stipsan](https://github.com/stipsan)! - Rebuild the published WebAssembly after Cargo.lock dependency bumps.

## 0.7.11

### Patch Changes

- [#171](https://github.com/sanity-labs/groq-content-mapper/pull/171) [`d38ea76`](https://github.com/sanity-labs/groq-content-mapper/commit/d38ea76192925705170618476113c062b8c2a959) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.10

### Patch Changes

- [#167](https://github.com/sanity-labs/groq-content-mapper/pull/167) [`ac09615`](https://github.com/sanity-labs/groq-content-mapper/commit/ac096150b8223d467cd3ad2510fd90cca0bb2bff) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.9

### Patch Changes

- [#163](https://github.com/sanity-labs/groq-content-mapper/pull/163) [`470a80b`](https://github.com/sanity-labs/groq-content-mapper/commit/470a80b219cbd9c6f6213396cd59e00f6b315114) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.8

### Patch Changes

- [#161](https://github.com/sanity-labs/groq-content-mapper/pull/161) [`c022c1f`](https://github.com/sanity-labs/groq-content-mapper/commit/c022c1fb531a6ad261cbbe7211bd1a28def572b6) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

- [#160](https://github.com/sanity-labs/groq-content-mapper/pull/160) [`c6627e3`](https://github.com/sanity-labs/groq-content-mapper/commit/c6627e3c98342d05137141bcd6bac14e15f28b68) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.7

### Patch Changes

- [#150](https://github.com/sanity-labs/groq-content-mapper/pull/150) [`1a22bf6`](https://github.com/sanity-labs/groq-content-mapper/commit/1a22bf62075f36a03759c741d308e205cd45c1db) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.6

### Patch Changes

- [#127](https://github.com/sanity-labs/groq-content-mapper/pull/127) [`9bc358c`](https://github.com/sanity-labs/groq-content-mapper/commit/9bc358cff3d61237e3e680066ed1ee3327b9955b) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.5

### Patch Changes

- [#124](https://github.com/sanity-labs/groq-content-mapper/pull/124) [`72348e8`](https://github.com/sanity-labs/groq-content-mapper/commit/72348e8ee1c613fde4eb13bac69c620e49c0736c) Thanks [@stipsan](https://github.com/stipsan)! - Rebuild the published WebAssembly from the locked groq-format revision.

## 0.7.4

### Patch Changes

- [#120](https://github.com/sanity-labs/groq-content-mapper/pull/120) [`d3364d1`](https://github.com/sanity-labs/groq-content-mapper/commit/d3364d16e69c3503b792552aebfa27182bb9085f) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.3

### Patch Changes

- [#116](https://github.com/sanity-labs/groq-content-mapper/pull/116) [`3ee1576`](https://github.com/sanity-labs/groq-content-mapper/commit/3ee1576a6e7b0da73f507638838de426c38cc390) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.7.2

### Patch Changes

- [#114](https://github.com/sanity-labs/groq-content-mapper/pull/114) [`d16ccdf`](https://github.com/sanity-labs/groq-content-mapper/commit/d16ccdf690fa7274b34c4fbd1dad5434d12c6a4a) Thanks [@stipsan](https://github.com/stipsan)! - Update dependencies.

## 0.7.1

### Patch Changes

- [#112](https://github.com/sanity-labs/groq-content-mapper/pull/112) [`e0d5d19`](https://github.com/sanity-labs/groq-content-mapper/commit/e0d5d19b93869b53d5d9c8f9b2a21ef66a3f8789) Thanks [@stipsan](https://github.com/stipsan)! - Update dependencies.

## 0.7.0

### Minor Changes

- [#106](https://github.com/sanity-labs/groq-content-mapper/pull/106) [`17b8329`](https://github.com/sanity-labs/groq-content-mapper/commit/17b83294e93a9e2d211b48de70b72971f0336490) Thanks [@stipsan](https://github.com/stipsan)! - **Breaking:** remove the `prettify` option and its `width` setting, including from `generateGroqModule`. `prettify` is no longer accepted. A `.groq` import is typed as the query as written, with the custom functions it calls prepended exactly as they are written in their files. The hover doc comment shows that same text in a fenced `groq` block, with the source's line breaks. `minify` is unchanged, including dropping a trailing comma from an object, a projection, an array, or a function argument list.

## 0.6.2

### Patch Changes

- [#102](https://github.com/sanity-labs/groq-content-mapper/pull/102) [`16d5898`](https://github.com/sanity-labs/groq-content-mapper/commit/16d58988510e6344e36967068916a27b76d21d90) Thanks [@stipsan](https://github.com/stipsan)! - Drop a trailing comma when minifying a GROQ query. An object, a projection, an array, and a function argument list lose a final comma the query does not need. Comments, whitespace, and the rest of minify are unchanged, and prettify is untouched.

## 0.6.1

### Patch Changes

- [#101](https://github.com/sanity-labs/groq-content-mapper/pull/101) [`4b0c60d`](https://github.com/sanity-labs/groq-content-mapper/commit/4b0c60d6f656ee9aa186cebbad657fb78b9a5a9a) Thanks [@stipsan](https://github.com/stipsan)! - Show a `.groq` import's query on its own lines when it is hovered. TypeScript prints the string literal type on one line with `\n` escapes, so the declaration now also carries the query, prettified unless `prettify` is off, in a doc comment as a fenced `groq` block. The hover renders that block below the type, and the Sanity VS Code extension highlights it. The type itself is unchanged.

## 0.6.0

### Minor Changes

- [#92](https://github.com/sanity-labs/groq-content-mapper/pull/92) [`838aac9`](https://github.com/sanity-labs/groq-content-mapper/commit/838aac923ae5497ab35857597bcf2db95cbbcbe3) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update `@babel/generator` and `@babel/types` to v8. Babel 8 needs Node.js `^22.18.0 || >=24.11.0`, so that is now the supported range.

## 0.5.2

### Patch Changes

- [#98](https://github.com/sanity-labs/groq-content-mapper/pull/98) [`b4f9f89`](https://github.com/sanity-labs/groq-content-mapper/commit/b4f9f89e7082304820a553e5d73dc20d1343dcc1) Thanks [@stipsan](https://github.com/stipsan)! - Write the type of a `.groq` default import as a template literal prefixed with `/* groq */`, keeping the query's line breaks in the literal. That is the spelling the Sanity VS Code extension highlights. The type is still that same string. Prettify, the prepended custom functions and loader minify are unchanged.

## 0.5.1

### Patch Changes

- [#96](https://github.com/sanity-labs/groq-content-mapper/pull/96) [`bbe61eb`](https://github.com/sanity-labs/groq-content-mapper/commit/bbe61eb28e91ad5b8889e5279a9541a4bea81a89) Thanks [@stipsan](https://github.com/stipsan)! - Document the hover on a `.groq` import: custom functions prepended, prettified by default and as written with `prettify` off. Document what `minify` does to the payload, including that `{comments: true}` keeps Studio search `findability-mvi` prefixes and the default strips them.

## 0.5.0

### Minor Changes

- [#94](https://github.com/sanity-labs/groq-content-mapper/pull/94) [`a38284a`](https://github.com/sanity-labs/groq-content-mapper/commit/a38284ae1d90bd796077ecb7a6176eea4f62b125) Thanks [@stipsan](https://github.com/stipsan)! - Prettify the type of a `.groq` default import with the [groq-format](https://github.com/atombender/groq-format) crate, built into the package's WebAssembly next to the parser. The hover text of `import posts from './posts.groq'` is the query, with the custom functions it calls prepended, formatted and wrapped to 80 columns, comments kept. A new `prettify` option sets the column width with `{"width": 120}`, and `"prettify": false` turns it off, typing the import as written. It is on by default. The loaders never prettify, so `minify` alone decides the string at run time. `generateGroqModule` takes the same `prettify` option, with the same default.

## 0.4.0

### Minor Changes

- [#91](https://github.com/sanity-labs/groq-content-mapper/pull/91) [`ce8de4d`](https://github.com/sanity-labs/groq-content-mapper/commit/ce8de4d0a2ffd07ebd8e6869b6fa11bdeca2c835) Thanks [@stipsan](https://github.com/stipsan)! - Minify in the loaders only, not in TypeScript types. The type of a `.groq` default import is the query as written in its file, comments and whitespace included, with the custom functions it calls prepended, each exactly as written in its own file. Hovering `postsBySearch` in `import postsBySearch from './postsBySearch.groq'` shows that text, never a minified form. The `minify` option is unchanged and the loaders still apply it at run time, after prepending the same functions: `true`, the default, and `{comments: false}` strip and minify the query, and `{comments: true}` and `false` keep it as written. It is expected that the hover type and the runtime string differ when `minify` is on. `QueryResponse`, `QueryParams` and the other generated types are unchanged.
  
  `generateGroqModule` no longer takes a `literal` option: the string type is `query`, as written.

## 0.3.0

### Minor Changes

- [#85](https://github.com/sanity-labs/groq-content-mapper/pull/85) [`25bda0a`](https://github.com/sanity-labs/groq-content-mapper/commit/25bda0a5db4f6b17eb55201bcbb9349b4a9513c1) Thanks [@stipsan](https://github.com/stipsan)! - **Breaking:** rename the `minimize` option to `minify`, and turn it on by default. Every `.groq` import is now typed as, and delivered by the loaders as, the query with comments removed and whitespace collapsed. `minify: true` is the same as `minify: {comments: false}`. Set `minify: {comments: true}`, or `minify: false`, to keep queries as written. `minimize` is no longer accepted: rename it to `minify`.
  
  The content mapper and the loaders share one default, so an import's type and the string it delivers agree. Text imports that a runtime or bundler handles itself (Bun, Deno, esbuild, webpack, Rspack, Rolldown, Node's `--experimental-import-text`), and a loader that finds no `tsconfig.json`, still deliver the file as it is, so with `minify` on their literal type does not match the string at run time. Query text changes after upgrading, so expect a one-time miss on caches keyed by it.

## 0.2.0

### Minor Changes

- [#83](https://github.com/sanity-labs/groq-content-mapper/pull/83) [`50a84ad`](https://github.com/sanity-labs/groq-content-mapper/commit/50a84adfb7ad51c52e54a61cfd75c24633bae6fc) Thanks [@stipsan](https://github.com/stipsan)! - `.groq` imports are plain imports, run by this package's loaders: the Node preload, the Vite plugin, the Jest transformer, `withGroqFiles` for Next.js, and a new webpack loader at `./loader`. A `with {type: 'text'}` import still works where the runtime or bundler handles the attribute, but delivers the file as it is.
  
  Add the `functions` option: files or globs of custom GROQ function definitions. A query that calls one gets its definition, and those of the functions it calls, prepended, both in its type and by the Node preload, the Vite plugin, the Jest transformer and the webpack loader. The definitions are read with GROQ's Rust parser, groq-parser, built to WebAssembly. `minimize` drops comments and whitespace from the emitted query.

## 0.1.14

### Patch Changes

- [#68](https://github.com/sanity-labs/groq-content-mapper/pull/68) [`76274e5`](https://github.com/sanity-labs/groq-content-mapper/commit/76274e53e019af57131d2232a8f6fdca04fca6ea) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.13

### Patch Changes

- [#69](https://github.com/sanity-labs/groq-content-mapper/pull/69) [`08fda00`](https://github.com/sanity-labs/groq-content-mapper/commit/08fda00edfe9b26d3456bc222a13120823db0d92) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.12

### Patch Changes

- [#62](https://github.com/sanity-labs/groq-content-mapper/pull/62) [`15f6dec`](https://github.com/sanity-labs/groq-content-mapper/commit/15f6dec2be3bbac5895a9e20f31aa745cd5a608a) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.11

### Patch Changes

- [#58](https://github.com/sanity-labs/groq-content-mapper/pull/58) [`c795767`](https://github.com/sanity-labs/groq-content-mapper/commit/c79576730f9036acb44fedda7592a69753676fb1) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.10

### Patch Changes

- [#47](https://github.com/sanity-labs/groq-content-mapper/pull/47) [`13cadee`](https://github.com/sanity-labs/groq-content-mapper/commit/13cadeecb321c8cf18d63227f920a4af4eef3667) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.9

### Patch Changes

- [#44](https://github.com/sanity-labs/groq-content-mapper/pull/44) [`2d30d3b`](https://github.com/sanity-labs/groq-content-mapper/commit/2d30d3b70a451457b79322303db1dda9f614e038) Thanks [@squiggler-app](https://github.com/apps/squiggler-app)! - Update dependencies.

## 0.1.8

### Patch Changes

- [#14](https://github.com/sanity-labs/groq-content-mapper/pull/14) [`38f43ef`](https://github.com/sanity-labs/groq-content-mapper/commit/38f43ef75558b5d29ba73f3341daa8ce1a66bb23) Thanks [@stipsan](https://github.com/stipsan)! - `include` in `schemas` now takes globs such as `src/**/*.groq`, as well as folders

## 0.1.7

### Patch Changes

- [#36](https://github.com/sanity-labs/groq-content-mapper/pull/36) [`fe76d70`](https://github.com/sanity-labs/groq-content-mapper/commit/fe76d70f9bc525f478fef223251493f2ba8c99db) Thanks [@stipsan](https://github.com/stipsan)! - README: show `schemaExtraction.workspace` commented out in the "Generate a schema" snippet. The CLI matches that value against the workspace `name`, and it is required when `sanity.config.ts` exports an array of named workspaces.

- [#35](https://github.com/sanity-labs/groq-content-mapper/pull/35) [`0fc2a5e`](https://github.com/sanity-labs/groq-content-mapper/commit/0fc2a5ead06becf0e2fab7220235f28ae3ddebea) Thanks [@stipsan](https://github.com/stipsan)! - The Vite plugin loads a `.groq` file whose folder or file name has a `#` or `?` in it.

## 0.1.6

### Patch Changes

- [#32](https://github.com/sanity-labs/groq-content-mapper/pull/32) [`2fc56f1`](https://github.com/sanity-labs/groq-content-mapper/commit/2fc56f1f3bf52d299138794279860389d0e59638) Thanks [@stipsan](https://github.com/stipsan)! - The Node preload loads a `.groq` file whose folder or file name has a `#` or `?` in it.

- [#33](https://github.com/sanity-labs/groq-content-mapper/pull/33) [`f0e7012`](https://github.com/sanity-labs/groq-content-mapper/commit/f0e7012e4822e39b1383bfc706e6a7afca5dfce6) Thanks [@stipsan](https://github.com/stipsan)! - README: spell out `schemaExtraction`'s `path` and `enforceRequiredFields` defaults in the "Generate a schema" `sanity.cli.ts` snippet, so the output path lines up with the mapper's own `schema.json` setting.

- [#31](https://github.com/sanity-labs/groq-content-mapper/pull/31) [`2d386b9`](https://github.com/sanity-labs/groq-content-mapper/commit/2d386b96398abe6abd233251304f9d3279c196dc) Thanks [@stipsan](https://github.com/stipsan)! - Type a `.groq` module against a schema with a type named `record`. Its alias, `Record`, shadowed TypeScript's `Record` in `QueryParams`, so the module failed with "Type 'Record' is not generic". It is now `Record_2` within the module.

## 0.1.5

### Patch Changes

- [#21](https://github.com/sanity-labs/groq-content-mapper/pull/21) [`525628e`](https://github.com/sanity-labs/groq-content-mapper/commit/525628e839700074edc2bfc4e755fff6150aaec4) Thanks [@stipsan](https://github.com/stipsan)! - Say what is wrong with a `schemas` entry in plain words, such as `Unknown key "typo"` or `A folder in "include" must be a path` at the folder's index, instead of valibot's `Invalid key: Expected never`. A file system root, `/` or `C:\`, as an `include` folder now contains the files under it.

- [#27](https://github.com/sanity-labs/groq-content-mapper/pull/27) [`6e4ed32`](https://github.com/sanity-labs/groq-content-mapper/commit/6e4ed32cc36d0972b81514ac9f099d84a2a10b4a) Thanks [@stipsan](https://github.com/stipsan)! - `serveJsonRpc` answers a handler that resolves to `undefined` with `"result": null`. The response had no `result`, which JSON-RPC 2.0 requires on success.

- [#21](https://github.com/sanity-labs/groq-content-mapper/pull/21) [`525628e`](https://github.com/sanity-labs/groq-content-mapper/commit/525628e839700074edc2bfc4e755fff6150aaec4) Thanks [@stipsan](https://github.com/stipsan)! - Type queries whose slice bounds are expressions, such as `[-3...$end]`, `[($start)..$start + $size]` or `[-$n..-1]`. These run fine, but a `.groq` file using one lost its types to a "slicing must use constant numbers" error.

## 0.1.4

### Patch Changes

- [#22](https://github.com/sanity-labs/groq-content-mapper/pull/22) [`e76cb0a`](https://github.com/sanity-labs/groq-content-mapper/commit/e76cb0a4b58a268e789a136e156337bd87d1aaf8) Thanks [@stipsan](https://github.com/stipsan)! - Type a `.groq` file whose last line is a `//` comment with no newline after it. groq-js reported a syntax error for it.

## 0.1.3

### Patch Changes

- [#20](https://github.com/sanity-labs/groq-content-mapper/pull/20) [`01cb51f`](https://github.com/sanity-labs/groq-content-mapper/commit/01cb51f30b717951fe830c5d5129f1f9f7865dbd) Thanks [@stipsan](https://github.com/stipsan)! - Update `@babel/generator` and `@babel/types` to ^7.29.8.

## 0.1.2

### Patch Changes

- [#17](https://github.com/sanity-labs/groq-content-mapper/pull/17) [`b0ba1b2`](https://github.com/sanity-labs/groq-content-mapper/commit/b0ba1b2d66420d4a47724d2fe3d7988b55aa3f93) Thanks [@stipsan](https://github.com/stipsan)! - Bump `@sanity/codegen` to 8.3.0, which exports `SchemaTypeGenerator` publicly. The internal fallback this package used while the API was private is removed.

- [#16](https://github.com/sanity-labs/groq-content-mapper/pull/16) [`64ad90e`](https://github.com/sanity-labs/groq-content-mapper/commit/64ad90e01857ad97717cf774fc9f5d00e2e2f01c) Thanks [@stipsan](https://github.com/stipsan)! - Infer the type of a param compared against `^`

- [#18](https://github.com/sanity-labs/groq-content-mapper/pull/18) [`84e1f6f`](https://github.com/sanity-labs/groq-content-mapper/commit/84e1f6fb08ebe1cb6985678add95885de8ffdb5b) Thanks [@stipsan](https://github.com/stipsan)! - README: rename the example query's `$searchQuery` param to `$q` and order by `publishedAt` instead of `_createdAt`, and add a "Generate a schema" section showing the minimal `sanity.cli.ts`/`sanity.config.ts` needed for `sanity schema extract` to produce `schema.json`.

## 0.1.1

### Patch Changes

- [#4](https://github.com/sanity-labs/groq-content-mapper/pull/4) [`0a9cfa6`](https://github.com/sanity-labs/groq-content-mapper/commit/0a9cfa658c91852451a1fea1a73da0f495f409a2) Thanks [@stipsan](https://github.com/stipsan)! - Pin `@sanity/codegen` to an exact version. Each new release is adopted on its own, after CI.

- [#3](https://github.com/sanity-labs/groq-content-mapper/pull/3) [`30e2535`](https://github.com/sanity-labs/groq-content-mapper/commit/30e2535e70dcf55b774f8bff25f5d5dde16a6f9a) Thanks [@stipsan](https://github.com/stipsan)! - State the TypeScript 7.1, Node.js, and `tsc --runExternalCode` requirements at the top of the README.

## 0.1.0

### Minor Changes

- [#1](https://github.com/sanity-labs/groq-content-mapper/pull/1) [`3a68173`](https://github.com/sanity-labs/groq-content-mapper/commit/3a68173be179605a27c15061a792cac70641fb48) Thanks [@stipsan](https://github.com/stipsan)! - Type `.groq` file imports with a TypeScript 7.1 content mapper, configured in `tsconfig.json` with the schema `sanity schema extract` writes, and run them with `/register` (Node), `/vite`, `/jest` or `/next`.
