## Text

````ts
// Source: query.groq
/** The result of this query, as `client.fetch` resolves it. */
export type QueryResponse = Array<{
  _id: string;
  heading: string | null;
  "café": number | null;
  links: {
    author: {
      name: string | null;
    } | null;
    kind: "popular" | "quiet";
  };
  tags: Array<string>;
} | {
  _id: string;
  heading: string | null;
  "café": number | null;
  links: {
    author: {
      name: string | null;
    } | null;
    kind: "popular" | "quiet";
  };
  tags: Array<never>;
}>;

/** The values for the `$` placeholders in this query. */
export type QueryParams = {
  role: "admin" | "member";
  limit: number;
};

/**
 * ```groq
 * // Posts, with what each links to.
 * *[_type == "post" && role == $role] | order(_createdAt desc) [0...$limit] {
 *   _id,
 *   'heading': title,
 *   "caf\u00e9": views,
 *   "links": {
 *     "author": author->{name},
 *     "kind": select(views > 100 => "popular", "quiet")
 *   },
 *   ...select(defined(tags) => {tags}, {"tags": []})
 * }
 * ```
 */
declare const query: /* groq */ `// Posts, with what each links to.
*[_type == "post" && role == $role] | order(_createdAt desc) [0...$limit] {
  _id,
  'heading': title,
  "caf\\u00e9": views,
  "links": {
    "author": author->{name},
    "kind": select(views > 100 => "popular", "quiet")
  },
  ...select(defined(tags) => {tags}, {"tags": []})
}
` & {
  readonly __groqResult?: QueryResponse;
  readonly __groqParams?: QueryParams;
};

export default query;

````

## Verbatim mappings

```ts 124-3 113-3 All -Rename
_id
```

```ts 139-7 121-7 All
heading
```

```ts 190-5 163-5 All
links
```

```ts 203-6 178-6 All
author
```

```ts 219-4 196-4 All -Rename
name
```

```ts 258-4 208-4 All
kind
```

```ts 292-4 292-4 All -Rename
tags
```

```ts 321-3 113-3 All -Rename
_id
```

```ts 336-7 121-7 All
heading
```

```ts 387-5 163-5 All
links
```

```ts 400-6 178-6 All
author
```

```ts 416-4 196-4 All -Rename
name
```

```ts 455-4 208-4 All
kind
```

```ts 489-4 301-4 All
tags
```

```ts 602-4 65-4 All -Rename
role
```

```ts 630-5 102-5 All -Rename
limit
```

## Atom mappings

| Original |  | Virtual |  | Hover | SignatureHelp | Completion | Definition | TypeDefinition | Implementation | References | DocumentHighlights | CallHierarchy | CodeActions | Formatting | InlayHints | SemanticTokens | FoldingRanges | SelectionRanges | LinkedEditing | AutoInsert | DocumentSymbols | CodeLens |
| --- | --: | --- | --: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
|  | 0 | `QueryResponse` | 98 |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |
| `"caf\u00e9"` | 140 | `"café"` | 165 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `"caf\u00e9"` | 140 | `"café"` | 362 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
|  | 0 | `QueryParams` | 584 |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |
|  | 0 | `query` | 1037 |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |
