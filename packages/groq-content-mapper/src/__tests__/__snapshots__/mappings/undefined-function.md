## Text

````ts
// Source: query.groq
/** The result of this query, as `client.fetch` resolves it. */
export type QueryResponse = unknown;

/** The values for the `$` placeholders in this query. */
export type QueryParams = Record<string, unknown>;

/**
 * ```groq
 * *[_type == "post"]{title, "n": nope(title)}
 * ```
 */
declare const query: /* groq */ `*[_type == "post"]{title, "n": nope(title)}
` & {
  readonly __groqResult?: QueryResponse;
  readonly __groqParams?: QueryParams;
};

export default query;

````

## Atom mappings

| Original |  | Virtual |  | Definition | References |
| --- | --: | --- | --: | :-: | :-: |
|  | 0 | `QueryResponse` | 98 | ✓ | ✓ |
|  | 0 | `QueryParams` | 194 | ✓ | ✓ |
|  | 0 | `query` | 321 | ✓ | ✓ |

## Diagnostics

- `31:4`: `Undefined function: nope`
