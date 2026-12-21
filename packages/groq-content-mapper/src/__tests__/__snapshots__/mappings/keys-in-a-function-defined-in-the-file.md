## Text

````ts
// Source: query.groq
/** The result of this query, as `client.fetch` resolves it. */
export type QueryResponse = Array<{
  card: {
    title: string | null;
    by: string | null;
  };
}>;

/** The values for the `$` placeholders in this query. */
export type QueryParams = Record<string, never>;

/**
 * ```groq
 * fn post::card($post) = $post{title, "by": author->name};
 * *[_type == "post"]{"card": post::card(@)}
 * ```
 */
declare const query: /* groq */ `fn post::card($post) = $post{title, "by": author->name};
*[_type == "post"]{"card": post::card(@)}
` & {
  readonly __groqResult?: QueryResponse;
  readonly __groqParams?: QueryParams;
};

export default query;

````

## Verbatim mappings

```ts 124-4 77-4 All
card
```

```ts 136-5 29-5 All -Rename
title
```

```ts 162-2 37-2 All
by
```

## Atom mappings

| Original |  | Virtual |  | Definition | References |
| --- | --: | --- | --: | :-: | :-: |
|  | 0 | `QueryResponse` | 98 | ✓ | ✓ |
|  | 0 | `QueryParams` | 261 | ✓ | ✓ |
|  | 0 | `query` | 444 | ✓ | ✓ |
