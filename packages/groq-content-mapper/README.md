# @sanity-labs/groq-content-mapper

Typed `.groq` file imports for TypeScript 7.1 and later. Import a `.groq` file as a string whose result and parameter types are inferred directly from your Sanity schema—no generated files and no globals.

Beyond replacing Sanity TypeGen, it adds:

- **Typed GROQ parameters, not just responses** — infers and checks `$param` types alongside `QueryResponse` on `client.fetch` (via `@sanity/client` [PR #1373](https://github.com/sanity-io/client/pull/1373)) and any helper reading the structural `GroqQuery` brand.
- **Reusable custom GROQ functions (`fn`)** — author `fn` definitions in shared `.groq` files via `options.functions` and prepend only what each query calls, both in types and at runtime.
- **Runtime GROQ query minifier** — the loaders strip comments and collapse whitespace by default (`options.minify`) for smaller payloads with identical behavior, and can be disabled with `minify: false` or `minify: {comments: true}` to keep queries and comments untouched.

## Requirements

- **TypeScript 7.1+** (content mappers were introduced in 7.1).
- **Node.js 22.18+ or 24.11+.**
- **Type-check with `tsc --noEmit --runExternalCode`.** Without `--runExternalCode`, TypeScript does not run content mappers and `.groq` imports are untyped.

```jsonc
// package.json
{
  "scripts": {
    "typecheck": "tsc --noEmit --runExternalCode",
  },
}
```

## Setup

Install the package and TypeScript 7.1+:

```sh
npm install -D @sanity-labs/groq-content-mapper typescript
```

If you run `.groq` imports on Node via the preload hook rather than a bundler, install `@sanity-labs/groq-content-mapper` as a regular dependency.

### 1. Extract your Sanity schema

Run `sanity schema extract` in your Sanity Studio directory to generate `schema.json`:

```sh
npx sanity schema extract
```

Configure the output path or workspace in `sanity.cli.ts` if needed:

```ts
// sanity.cli.ts
import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {projectId: 'myprojectid', dataset: 'production'},
  schemaExtraction: {
    path: './schema.json', // default
    enforceRequiredFields: false, // default
    // workspace: 'production', // required when sanity.config.ts exports named workspaces
  },
})
```

### 2. Configure `tsconfig.json`

Add the content mapper entry and point `options.schema` at `schema.json` (paths are relative to `tsconfig.json`):

```jsonc
// tsconfig.json
{
  "compilerOptions": {/* ... */},
  "contentMappers": [
    {
      "package": "@sanity-labs/groq-content-mapper",
      "options": {"schema": "./schema.json"},
    },
  ],
}
```

The package maps `.groq` files by default. Pass `"extensions": [".sanity.groq"]` to restrict typing to a different extension (note that the runtime [loaders](#running-the-imports) still match `*.groq`).

`schema.json` is watched, so re-extracting it updates types automatically. Parse errors in `.groq` files are reported as `error groq2`; unknown parts fall back to `unknown`.

### 3. Editor (VS Code / Cursor)

Install the TypeScript 7 extension (`TypeScriptTeam.native-preview`) and point it at the workspace's TypeScript 7.1+ (the extension bundles 7.0):

```jsonc
// .vscode/settings.json
{
  "js/ts.experimental.useTsgo": true,
  "js/ts.tsdk.path": "./node_modules/typescript",
}
```

Trust the workspace and allow the extension to use the workspace TypeScript version when prompted.

## Usage

```groq
// postsBySearch.groq
*[_type == "post" && title match $q] | order(publishedAt desc) [$start...$end] {
  _id,
  title,
  slug
}
```

```ts
import postsBySearch, {type QueryResponse} from './postsBySearch.groq'

const posts = await client.fetch(postsBySearch, {q: 'foo', start: 0, end: 10})
//    ^? QueryResponse, with params type-checked
```

Each `.groq` module exposes three exports:

- **Default export**: the query string, typed as a `/* groq */` template literal of the query as written (with any called [custom functions](#custom-groq-functions) prepended) intersected with result and parameter brands, assignable to `string`.
- **`QueryResponse`**: the inferred result type (`[0]` produces `T | null`).
- **`QueryParams`**: the expected `$` parameter object. Parameters compared to schema fields take the field's type, `match` takes `string`, slice bounds take `number`, and anything unconstrained is `unknown`. Queries without parameters type `QueryParams` as `Record<string, never>`.

````ts
export type QueryResponse = Array<{_id: string; title: string | null; slug: Slug | null}>
export type QueryParams = {q: string; start: number; end: number}
/**
 * ```groq
 * *[_type == "post" && title match $q] | order(publishedAt desc) [$start...$end] {
 *   _id,
 *   title,
 *   slug
 * }
 * ```
 */
declare const query: /* groq */ `*[_type == "post" && title match $q] | order(publishedAt desc) [$start...$end] {
  _id,
  title,
  slug
}` & {
  readonly __groqResult?: QueryResponse
  readonly __groqParams?: QueryParams
}
export default query
````

`client.fetch(query, params)` infers both result and parameter types once `@sanity/client` includes [sanity-io/client#1373](https://github.com/sanity-io/client/pull/1373). On older versions, pass the result type explicitly: `client.fetch<QueryResponse>(query, params)`. The package also exports `GroqQuery<Query, Result, Params>`, `GroqResult<Q>`, and `GroqParams<Q>`.

Type-only imports are erased at build time, so they require no loader and keep the query string out of the bundle:

```ts
import type {QueryResponse} from './postsBySearch.groq'

export function PostList(props: {posts: QueryResponse}) {}
```

### Hover preview

Hovering an imported query shows TypeScript's escaped string literal type followed by a fenced `groq` doc comment with the full, unformatted query (including any prepended custom functions), highlighted when the [Sanity VS Code extension](https://marketplace.visualstudio.com/items?itemName=sanity-io.vscode-sanity) is installed. Queries containing `*/` omit the doc comment.

![Hover on a .groq import showing the escaped type and the full query below it](./docs/hover-query.png)

## Oxlint

`oxlint` works out of the box alongside `@sanity-labs/groq-content-mapper` for standard linting:

```sh
oxlint
```

### `--type-aware` and `--type-check`

Oxlint's type-aware flags require `oxlint-tsgolint` and invoke TypeScript 7's native compiler (`tsgolint`):

- `oxlint --type-aware` (or `"options": {"typeAware": true}` in `.oxlintrc.json`) runs lint rules that require type information.
- `oxlint --type-aware --type-check` (or `"options": {"typeAware": true, "typeCheck": true}`) also reports TypeScript compiler diagnostics. `--type-check` requires `--type-aware`.

**Current limitation:** `oxlint` and `oxlint-tsgolint` do not pass `--runExternalCode` to TypeScript. When `tsconfig.json` has a `contentMappers` entry, both `oxlint --type-aware` and `oxlint --type-aware --type-check` fail with:

```text
error typescript(tsconfig-error): Invalid tsconfig
help: Content mappers require the '--runExternalCode' command line flag to be enabled.
```

Passing `--tsconfig` to `oxlint` does not bypass this because `--tsconfig` only overrides import resolution; `oxlint-tsgolint` still discovers `tsconfig.json`.

**Recommended setup:** run `oxlint` without `--type-aware` / `--type-check` for packages that use `contentMappers`, and run `tsc --noEmit --runExternalCode` for type-checking:

```jsonc
// package.json
{
  "scripts": {
    "lint": "oxlint",
    "typecheck": "tsc --noEmit --runExternalCode",
  },
}
```

```jsonc
// .oxlintrc.json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "options": {
    "typeAware": false,
    "typeCheck": false,
  },
}
```

In a monorepo, keep `contentMappers` in the `tsconfig.json` of packages that import `.groq` files and exclude those packages from type-aware `oxlint` runs.

## One schema per folder

For codebases querying multiple projects or datasets, map folders or globs to schemas with `schemas`:

```jsonc
// tsconfig.json
{
  "contentMappers": [
    {
      "package": "@sanity-labs/groq-content-mapper",
      "options": {
        "schemas": [
          {"include": "src/queries/blog", "schema": "schemas/blog.json"},
          {"include": ["src/queries/shop", "src/queries/checkout"], "schema": "schemas/shop.json"},
        ],
      },
    },
  ],
}
```

- A `.groq` file uses the deepest matching entry, falling back to top-level `schema` (or reporting a diagnostic if none is set).
- `include` accepts globs using `/` separators (e.g. `src/**/blog/*.groq`, `src/*/shop`). A glob matching a directory includes everything under it; depth is measured by the path before the first wildcard, and ties go to the first entry listed.
- `package.json` `imports` aliases (e.g. `"#queries/*": "./src/queries/*"`) resolve to the underlying file, so folder-based schemas still apply.

## Custom GROQ functions

Keep shared [custom GROQ functions](https://www.sanity.io/docs/content-lake/custom-groq-functions) in separate `.groq` files (each containing only `fn` definitions ending in `;`) and list them under `functions` as paths or globs relative to `tsconfig.json`:

```groq
// groq/image.groq
fn image::asset($asset) = $asset->{url, metadata};
fn image::field($image) = $image{crop, hotspot, "asset": image::asset(asset)};
```

```jsonc
// tsconfig.json
{
  "contentMappers": [
    {
      "package": "@sanity-labs/groq-content-mapper",
      "options": {"schema": "./schema.json", "functions": ["groq/*.groq"]},
    },
  ],
}
```

When a query calls a shared function, its definition—and any shared functions it calls transitively—is prepended once. Unused functions and functions defined locally in the query are skipped. Function names must be unique across all files matched by `functions`.

Both the content mapper (for types) and the package's [loaders](#running-the-imports) (at runtime) prepend these definitions by reading the nearest `tsconfig.json`. Function files are watched, so edits update types and trigger Vite reloads.

## Minify

`minify` is enabled by default in the loaders only (the TypeScript type is never minified). It strips comments, drops trailing commas, and collapses whitespace while preserving string literals and required token boundaries (such as `title match`).

| `minify`                    | Loader output                                     |
| --------------------------- | ------------------------------------------------- |
| unset, `true`               | Minified, comments stripped (`{comments: false}`) |
| `{comments: false}`         | Minified, comments stripped                       |
| `{comments: true}`, `false` | Kept as written, including comments & whitespace  |

Disable minification (or keep comments, e.g. for Studio `findability-mvi` query metadata) in `tsconfig.json`:

```jsonc
"options": {"schema": "./schema.json", "minify": {"comments": true}}
```

If a loader cannot find a `tsconfig.json` above a `.groq` file, it delivers the file as written.

### Size impact

Measured on two representative queries with prepended custom functions:

| Query            | `{comments: true}` | `{comments: false}` | Reduction           |
| ---------------- | -----------------: | ------------------: | ------------------- |
| `search.groq`    |        3,344 bytes |         2,425 bytes | 919 bytes (27.5%)   |
| `editorial.groq` |        3,551 bytes |         2,410 bytes | 1,141 bytes (32.1%) |

With `{comments: true}`, comments and formatting are preserved:

![Loader string with comments kept](./docs/minify-comments-true.png)

With `{comments: false}` (the default), comments and extra whitespace are stripped:

![Loader string minified](./docs/minify-comments-false.png)

## Running the imports

At runtime, use one of this package's loaders to import `.groq` files as modules (with custom functions prepended and minification applied):

| Runtime or bundler          | Setup                                                             |
| --------------------------- | ----------------------------------------------------------------- |
| Node 22.18+ and 24.11+      | `node --import @sanity-labs/groq-content-mapper/register main.ts` |
| Vite, Vitest, Rollup        | `@sanity-labs/groq-content-mapper/vite`                           |
| Sanity Studio, App SDK apps | `vite: {plugins: [groqFiles()]}` in `sanity.cli.ts`               |
| Next.js 16.3+               | `withGroqFiles` from `@sanity-labs/groq-content-mapper/next`      |
| webpack, Rspack             | `@sanity-labs/groq-content-mapper/loader`                         |
| Jest                        | `@sanity-labs/groq-content-mapper/jest`                           |

### Node

```sh
node --import @sanity-labs/groq-content-mapper/register main.ts
```

### Vite, Vitest, Rollup

```ts
// vite.config.ts
import groqFiles from '@sanity-labs/groq-content-mapper/vite'
import {defineConfig} from 'vite'

export default defineConfig({plugins: [groqFiles()]})
```

### Next.js

```ts
// next.config.ts
import {withGroqFiles} from '@sanity-labs/groq-content-mapper/next'

export default withGroqFiles(nextConfig)
```

`withGroqFiles` configures both Turbopack and webpack. It also replaces Next's built-in `next build` type-check (which omits `--runExternalCode`) with `tsc --noEmit --runExternalCode` in `compiler.runAfterProductionCompile`. If `typescript.ignoreBuildErrors` is already set, no type-check runs.

### webpack and Rspack

```js
// webpack.config.js
export default {
  module: {
    rules: [
      {test: /\.groq$/, type: 'javascript/auto', use: '@sanity-labs/groq-content-mapper/loader'},
    ],
  },
}
```

### Jest

```js
// jest.config.js
export default {
  transform: {'\\.groq$': '@sanity-labs/groq-content-mapper/jest'},
}
```

## Text imports

`import query from './posts.groq' with {type: 'text'}` type-checks identically and runs natively (without a loader) in Bun, Deno, esbuild, webpack 5.102+, Rspack 1.7+, Rolldown (`moduleTypes: {'.groq': 'text'}`), and Node 26.5+ (`--experimental-import-text`).

However, native text imports return the raw file contents—without prepending shared `functions` and without minification. Next.js and webpack bypass this package's loader for `with {type: 'text'}` imports, while the Node preload and Vite plugin still process them. Prefer plain imports with a loader when using shared functions or minification.

## Limitations

- Comparisons against `^` inside filters or `[]{...}` over non-object elements (e.g. `tags[@ == ^.title]`) type the parameter as `unknown`.
- `include` does not support negated globs (`!legacy` matches a folder literally named `!legacy`); use a deeper entry to override a subfolder's schema.
- New files matching a `functions` glob are picked up on the next project open (restart `tsc --watch` or the editor's TS server); edits to already-matched files apply immediately.
- In a CommonJS package (without `"type": "module"`), an `.mts` file importing a `.groq` file sees a CommonJS module object as the default import. Import from `.ts`/`.cts` or set `"type": "module"`.

## License

MIT
