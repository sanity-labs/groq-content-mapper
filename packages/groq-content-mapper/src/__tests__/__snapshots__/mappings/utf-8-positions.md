## Text

````ts
// Source: query.groq
/** The result of this query, as `client.fetch` resolves it. */
export type QueryResponse = Array<{
  title: string | null;
}>;

/** The values for the `$` placeholders in this query. */
export type QueryParams = {
  slug: string;
};

/**
 * ```groq
 * // 🦄 Every title
 * *[_type == "post" && slug.current == $slug]{title}
 * ```
 */
declare const query: /* groq */ `// 🦄 Every title
*[_type == "post" && slug.current == $slug]{title}
` & {
  readonly __groqResult?: QueryResponse;
  readonly __groqParams?: QueryParams;
};

export default query;

````

## Verbatim mappings

```ts 124-5 64-5 All -Rename
title
```

```ts 239-4 58-4 All -Rename
slug
```

## Atom mappings

| Original |  | Virtual |  | Definition | References |
| --- | --: | --- | --: | :-: | :-: |
|  | 0 | `QueryResponse` | 98 | ✓ | ✓ |
|  | 0 | `QueryParams` | 221 | ✓ | ✓ |
|  | 0 | `query` | 374 | ✓ | ✓ |
