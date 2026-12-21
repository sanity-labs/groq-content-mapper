## Text

````ts
// Source: query.groq
/** The result of this query, as `client.fetch` resolves it. */
export type QueryResponse = {
  title: string | null;
  author: string | null;
} | null;

/** The values for the `$` placeholders in this query. */
export type QueryParams = {
  slug: string;
};

/**
 * ```groq
 * *[_type == "post" && slug.current == $slug][0]{title, "author": author->name}
 * ```
 */
declare const query: /* groq */ `*[_type == "post" && slug.current == $slug][0]{title, "author": author->name}
` & {
  readonly __groqResult?: QueryResponse;
  readonly __groqParams?: QueryParams;
};

export default query;

````

## Verbatim mappings

```ts 118-5 47-5 All -Rename
title
```

```ts 142-6 55-6 All
author
```

```ts 264-4 38-4 All -Rename
slug
```

## Atom mappings

| Original |  | Virtual |  | Definition | References |
| --- | --: | --- | --: | :-: | :-: |
|  | 0 | `QueryResponse` | 98 | ✓ | ✓ |
|  | 0 | `QueryParams` | 246 | ✓ | ✓ |
|  | 0 | `query` | 403 | ✓ | ✓ |
